package snmp

import (
	"math"
	"testing"

	"github.com/gosnmp/gosnmp"
)

func TestNewClient_ValidationErrors(t *testing.T) {
	tests := []struct {
		name string
		cfg  Config
	}{
		{
			name: "port exceeds 65535",
			cfg:  Config{Host: "127.0.0.1", Port: 70000, Version: "v2c"},
		},
		{
			name: "unsupported version",
			cfg:  Config{Host: "127.0.0.1", Port: 161, Version: "v4"},
		},
		{
			name: "v3 missing username",
			cfg:  Config{Host: "127.0.0.1", Version: "v3", SecurityLevel: "noAuthNoPriv"},
		},
		{
			name: "v3 authNoPriv missing auth password",
			cfg: Config{
				Host:             "127.0.0.1",
				Version:          "v3",
				SecurityLevel:    "authNoPriv",
				SecurityUsername: "user",
				AuthProtocol:     "SHA",
			},
		},
		{
			name: "v3 authPriv missing priv protocol",
			cfg: Config{
				Host:             "127.0.0.1",
				Version:          "v3",
				SecurityLevel:    "authPriv",
				SecurityUsername: "user",
				AuthProtocol:     "SHA256",
				AuthPassword:     "secret123",
				PrivPassword:     "priv123",
			},
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			if _, err := NewClient(tc.cfg); err == nil {
				t.Fatalf("expected error for %s, got nil", tc.name)
			}
		})
	}
}

func TestBuildSetPDU_SupportedTypes(t *testing.T) {
	tests := []struct {
		name      string
		valueType string
		raw       interface{}
		wantType  gosnmp.Asn1BER
	}{
		{"integer from string", "integer", "-42", gosnmp.Integer},
		{"enum from float64", "enum", float64(2), gosnmp.Integer},
		{"unsigned32", "unsigned32", "100", gosnmp.Uinteger32},
		{"counter32", "counter32", uint32(500), gosnmp.Counter32},
		{"counter64", "counter64", "18446744073709551615", gosnmp.Counter64},
		{"gauge32", "gauge32", 42, gosnmp.Gauge32},
		{"timeticks", "timeticks", "12345", gosnmp.TimeTicks},
		{"ipaddress", "ipaddress", "192.168.1.10", gosnmp.IPAddress},
		{"objectidentifier", "objectidentifier", "1.3.6.1.2.1.1.1.0", gosnmp.ObjectIdentifier},
		{"bits hex", "bits", "0x0a0b", gosnmp.BitString},
		{"opaque", "opaque", "hello", gosnmp.Opaque},
		{"octetstring", "octetstring", "router-1", gosnmp.OctetString},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			pdu, err := buildSetPDU("1.3.6.1.2.1.1.5.0", tc.valueType, tc.raw)
			if err != nil {
				t.Fatalf("buildSetPDU(%s) returned error: %v", tc.valueType, err)
			}
			if pdu.Type != tc.wantType {
				t.Fatalf("pdu.Type = %v, want %v", pdu.Type, tc.wantType)
			}
		})
	}
}

func TestBuildSetPDU_InvalidInputs(t *testing.T) {
	tests := []struct {
		name      string
		valueType string
		raw       interface{}
	}{
		{"unsigned32 overflow", "unsigned32", uint64(math.MaxUint32) + 1},
		{"counter32 negative", "counter32", "-5"},
		{"gauge32 non-integer float", "gauge32", 12.34},
		{"integer non-numeric", "integer", "abc"},
		{"ipaddress invalid", "ipaddress", "999.999.999.999"},
		{"oid invalid", "objectidentifier", "not.an.oid"},
		{"bits invalid hex", "bits", "0xZZZZ"},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			if _, err := buildSetPDU("1.3.6.1.2.1.1.5.0", tc.valueType, tc.raw); err == nil {
				t.Fatalf("expected error for %s, got nil", tc.name)
			}
		})
	}
}
