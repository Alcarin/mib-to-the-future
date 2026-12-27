package app

import (
	"testing"

	"mib-to-the-future/backend/mib"
	"mib-to-the-future/backend/snmp"
)

func TestBuildTableRowsAndSorting(t *testing.T) {
	columns := []*mib.Node{
		{OID: "1.3.6.1.2.1.2.2.1.1", Name: "ifIndex"},
		{OID: "1.3.6.1.2.1.2.2.1.2", Name: "ifDescr"},
	}

	results := []snmp.Result{
		{OID: ".1.3.6.1.2.1.2.2.1.1.10", Value: "10", RawValue: "10", DisplayValue: "10"},
		{OID: ".1.3.6.1.2.1.2.2.1.2.10", Value: "eth10", RawValue: "eth10", DisplayValue: "eth10"},
		{OID: ".1.3.6.1.2.1.2.2.1.1.2", Value: "2", RawValue: "2", DisplayValue: "2"},
		{OID: ".1.3.6.1.2.1.2.2.1.2.2", Value: "eth2", RawValue: "eth2", DisplayValue: "eth2"},
	}

	rows := buildTableRows(results, columns)
	if len(rows) != 2 {
		t.Fatalf("expected 2 rows, got %d", len(rows))
	}
	if rows[0]["__instance"] != "2" || rows[1]["__instance"] != "10" {
		t.Fatalf("expected natural numeric sort [2, 10], got [%v, %v]", rows[0]["__instance"], rows[1]["__instance"])
	}
	if rows[0]["ifDescr"] != "eth2" || rows[0]["ifDescr__raw"] != "eth2" {
		t.Fatalf("unexpected first row values: %#v", rows[0])
	}
}

func TestMakeColumnLabelAndInferType(t *testing.T) {
	if got := makeColumnLabel("ifInOctets"); got != "If In Octets" {
		t.Fatalf("makeColumnLabel(ifInOctets) = %q, want %q", got, "If In Octets")
	}
	if got := makeColumnLabel("cpu_usage-pct"); got != "Cpu usage pct" {
		t.Fatalf("makeColumnLabel(cpu_usage-pct) = %q, want %q", got, "Cpu usage pct")
	}
	if got := inferColumnValueType("Counter64"); got != "number" {
		t.Fatalf("inferColumnValueType(Counter64) = %q, want number", got)
	}
	if got := inferColumnValueType("DisplayString"); got != "string" {
		t.Fatalf("inferColumnValueType(DisplayString) = %q, want string", got)
	}
}

func TestResolveTableSchemaFromTableRowAndColumn(t *testing.T) {
	db, err := mib.NewDatabase(t.TempDir())
	if err != nil {
		t.Fatalf("NewDatabase: %v", err)
	}
	defer db.Close()

	modID, err := db.SaveModule("IF-MIB", "if-mib.mib")
	if err != nil {
		t.Fatalf("SaveModule: %v", err)
	}

	nodes := []*mib.Node{
		{OID: "1.3.6.1.2.1.2.2", Name: "ifTable", Type: "table"},
		{OID: "1.3.6.1.2.1.2.2.1", Name: "ifEntry", ParentOID: "1.3.6.1.2.1.2.2", Type: "row"},
		{OID: "1.3.6.1.2.1.2.2.1.1", Name: "ifIndex", ParentOID: "1.3.6.1.2.1.2.2.1", Type: "column", Syntax: "Integer32"},
		{OID: "1.3.6.1.2.1.1.1", Name: "sysDescr", Type: "scalar", Syntax: "DisplayString"},
	}
	for _, n := range nodes {
		if err := db.SaveNode(n, modID); err != nil {
			t.Fatalf("SaveNode(%s): %v", n.Name, err)
		}
	}

	a := NewApp()
	a.mibDB = db

	for _, start := range nodes[:3] {
		tableNode, rowNode, cols, err := a.resolveTableSchema(start)
		if err != nil {
			t.Fatalf("resolveTableSchema(%s) failed: %v", start.Name, err)
		}
		if tableNode.OID != "1.3.6.1.2.1.2.2" || rowNode.OID != "1.3.6.1.2.1.2.2.1" || len(cols) != 1 {
			t.Fatalf("unexpected schema from %s: table=%s row=%s cols=%d", start.Name, tableNode.OID, rowNode.OID, len(cols))
		}
	}

	if _, _, _, err := a.resolveTableSchema(nodes[3]); err == nil {
		t.Fatalf("expected error resolving scalar as table")
	}
}

func TestInvalidateOIDCacheClearsStaleNegativeMiss(t *testing.T) {
	db, err := mib.NewDatabase(t.TempDir())
	if err != nil {
		t.Fatalf("NewDatabase: %v", err)
	}
	defer db.Close()

	a := NewApp()
	a.mibDB = db

	res := &snmp.Result{OID: ".1.3.6.1.4.1.9999.1.0", Value: "1", Type: "Integer"}
	a.enrichResult(res)
	if res.ResolvedName != "" {
		t.Fatalf("expected empty ResolvedName before MIB import, got %q", res.ResolvedName)
	}

	modID, err := db.SaveModule("VENDOR-MIB", "vendor.mib")
	if err != nil {
		t.Fatalf("SaveModule: %v", err)
	}
	if err := db.SaveNode(&mib.Node{
		OID:    "1.3.6.1.4.1.9999.1",
		Name:   "vendorStatus",
		Type:   "scalar",
		Syntax: "INTEGER { ok(1), fail(2) }",
	}, modID); err != nil {
		t.Fatalf("SaveNode: %v", err)
	}

	a.invalidateOIDCache()

	resAfter := &snmp.Result{OID: ".1.3.6.1.4.1.9999.1.0", Value: "1", Type: "Integer"}
	a.enrichResult(resAfter)
	if resAfter.ResolvedName != "vendorStatus" {
		t.Fatalf("expected vendorStatus after cache invalidation, got %q", resAfter.ResolvedName)
	}
	if resAfter.DisplayValue != "ok (1)" {
		t.Fatalf("expected formatted enum 'ok (1)', got %q", resAfter.DisplayValue)
	}
}

func TestPersistHostUsagePreservesExistingWriteCommunity(t *testing.T) {
	db, err := mib.NewDatabase(t.TempDir())
	if err != nil {
		t.Fatalf("NewDatabase: %v", err)
	}
	defer db.Close()

	a := NewApp()
	a.mibDB = db

	if _, err := db.SaveHost(mib.HostConfig{
		Address:        "10.0.0.5",
		Port:           161,
		Community:      "public",
		WriteCommunity: "secret-write",
		Version:        "v2c",
	}); err != nil {
		t.Fatalf("SaveHost: %v", err)
	}

	// Simulate read operation (e.g. TableTab / ChartTab) without writeCommunity
	a.persistHostUsage(snmp.Config{
		Host:      "10.0.0.5",
		Port:      161,
		Community: "public",
		Version:   "v2c",
	})

	saved, err := db.GetHost("10.0.0.5")
	if err != nil {
		t.Fatalf("GetHost: %v", err)
	}
	if saved.WriteCommunity != "secret-write" {
		t.Fatalf("WriteCommunity was clobbered: got %q, want %q", saved.WriteCommunity, "secret-write")
	}
}

func TestPersistHostUsageThrottlesIdenticalWrites(t *testing.T) {
	db, err := mib.NewDatabase(t.TempDir())
	if err != nil {
		t.Fatalf("NewDatabase: %v", err)
	}
	defer db.Close()

	a := NewApp()
	a.mibDB = db

	cfg := snmp.Config{Host: "10.0.0.99", Port: 161, Community: "public", Version: "v2c"}
	a.persistHostUsage(cfg)

	a.hostPersistMu.Lock()
	firstEntry, ok := a.lastHostPersist["10.0.0.99"]
	a.hostPersistMu.Unlock()
	if !ok {
		t.Fatalf("expected host persist cache entry to be populated")
	}

	// Second identical call should be throttled (savedAt unchanged)
	a.persistHostUsage(cfg)
	a.hostPersistMu.Lock()
	secondEntry := a.lastHostPersist["10.0.0.99"]
	a.hostPersistMu.Unlock()
	if !secondEntry.savedAt.Equal(firstEntry.savedAt) {
		t.Fatalf("expected second identical persistHostUsage call to be throttled")
	}

	// Changing port should bypass throttle and persist immediately
	cfg.Port = 1161
	a.persistHostUsage(cfg)
	saved, err := db.GetHost("10.0.0.99")
	if err != nil || saved == nil {
		t.Fatalf("GetHost: %v", err)
	}
	if saved.Port != 1161 {
		t.Fatalf("expected updated port 1161, got %d", saved.Port)
	}
}
