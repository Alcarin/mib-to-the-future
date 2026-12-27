package mib

import (
	"os"
	"path/filepath"
	"testing"
)

func TestExtractModuleName(t *testing.T) {
	dir := t.TempDir()
	mibPath := filepath.Join(dir, "TEST-MIB.mib")
	content := `-- Leading comment
MY-CUSTOM-MIB DEFINITIONS ::= BEGIN

IMPORTS
    MODULE-IDENTITY FROM SNMPv2-SMI;

END
`
	if err := os.WriteFile(mibPath, []byte(content), 0644); err != nil {
		t.Fatalf("WriteFile: %v", err)
	}

	name, err := extractModuleName(mibPath)
	if err != nil {
		t.Fatalf("extractModuleName failed: %v", err)
	}
	if name != "MY-CUSTOM-MIB" {
		t.Fatalf("extractModuleName = %q, want MY-CUSTOM-MIB", name)
	}
}

func TestExtractModuleName_MissingDefinition(t *testing.T) {
	dir := t.TempDir()
	mibPath := filepath.Join(dir, "BAD.mib")
	if err := os.WriteFile(mibPath, []byte("-- only comments\n"), 0644); err != nil {
		t.Fatalf("WriteFile: %v", err)
	}

	if _, err := extractModuleName(mibPath); err == nil {
		t.Fatalf("expected error when DEFINITIONS ::= BEGIN is missing")
	}
}

func TestPreloadStandardMIBs(t *testing.T) {
	dataDir := t.TempDir()
	db, err := NewDatabase(dataDir)
	if err != nil {
		t.Fatalf("NewDatabase: %v", err)
	}
	defer db.Close()

	parser := NewParser(db)
	if err := parser.PreloadStandardMIBs(dataDir); err != nil {
		t.Fatalf("PreloadStandardMIBs failed: %v", err)
	}

	node, err := db.GetNode("1.3.6.1.2.1.1.1")
	if err != nil || node == nil {
		t.Fatalf("expected sysDescr (1.3.6.1.2.1.1.1) to be preloaded, err=%v", err)
	}
	if node.Name != "sysDescr" {
		t.Fatalf("node.Name = %q, want sysDescr", node.Name)
	}
}
