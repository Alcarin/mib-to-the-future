package app

import (
	"fmt"
	"strings"
	"time"

	"mib-to-the-future/backend/mib"
	"mib-to-the-future/backend/snmp"
)

const hostPersistThrottle = 30 * time.Second

// ListHosts restituisce l'elenco degli host SNMP salvati, ordinati per ultimo utilizzo.
func (a *App) ListHosts() ([]mib.HostConfig, error) {
	if a.mibDB == nil {
		return nil, a.mibNotInitializedErr()
	}

	hosts, err := a.mibDB.ListHosts(0)
	if err != nil {
		return nil, fmt.Errorf("failed to list host configs: %w", err)
	}
	return hosts, nil
}

// SaveHost salva o aggiorna la configurazione SNMP di un host e restituisce la versione persistita.
func (a *App) SaveHost(config mib.HostConfig) (*mib.HostConfig, error) {
	if a.mibDB == nil {
		return nil, a.mibNotInitializedErr()
	}

	saved, err := a.mibDB.SaveHost(config)
	if err != nil {
		return nil, fmt.Errorf("failed to save host config: %w", err)
	}
	a.clearHostPersistCache(config.Address)
	return saved, nil
}

// DeleteHost rimuove definitivamente la configurazione di un host salvato.
func (a *App) DeleteHost(address string) error {
	if a.mibDB == nil {
		return a.mibNotInitializedErr()
	}
	if strings.TrimSpace(address) == "" {
		return fmt.Errorf("address is required")
	}

	if err := a.mibDB.DeleteHost(address); err != nil {
		return fmt.Errorf("failed to delete host config: %w", err)
	}
	a.clearHostPersistCache(address)
	return nil
}

func (a *App) clearHostPersistCache(address string) {
	key := strings.TrimSpace(address)
	if key == "" {
		return
	}
	a.hostPersistMu.Lock()
	if a.lastHostPersist != nil {
		delete(a.lastHostPersist, key)
	}
	a.hostPersistMu.Unlock()
}

func hostConfigSignature(config snmp.Config, address string) string {
	return fmt.Sprintf("%s|%d|%s|%s|%s|%s|%s|%s|%s|%s",
		address, config.Port, strings.ToLower(strings.TrimSpace(config.Version)),
		config.Community, strings.TrimSpace(config.WriteCommunity),
		config.ContextName, config.SecurityLevel, config.SecurityUsername,
		config.AuthProtocol, config.PrivProtocol,
	)
}

// persistHostUsage salva automaticamente la configurazione di un host quando viene utilizzato,
// evitando scritture SQLite ridondanti durante polling frequenti sullo stesso host.
func (a *App) persistHostUsage(config snmp.Config) {
	if a.mibDB == nil {
		return
	}

	address := strings.TrimSpace(config.Host)
	if address == "" {
		return
	}

	sig := hostConfigSignature(config, address)
	now := time.Now()
	a.hostPersistMu.Lock()
	if a.lastHostPersist == nil {
		a.lastHostPersist = make(map[string]hostPersistEntry)
	}
	if prev, ok := a.lastHostPersist[address]; ok && prev.signature == sig && now.Sub(prev.savedAt) < hostPersistThrottle {
		a.hostPersistMu.Unlock()
		return
	}
	a.hostPersistMu.Unlock()

	writeCommunity := strings.TrimSpace(config.WriteCommunity)
	if writeCommunity == "" && !strings.EqualFold(strings.TrimSpace(config.Version), "v3") {
		if existing, err := a.mibDB.GetHost(address); err == nil && existing != nil && strings.TrimSpace(existing.WriteCommunity) != "" {
			writeCommunity = existing.WriteCommunity
		}
	}

	hostConfig := mib.HostConfig{
		Address:          address,
		Port:             config.Port,
		Community:        config.Community,
		WriteCommunity:   writeCommunity,
		Version:          config.Version,
		ContextName:      config.ContextName,
		SecurityLevel:    config.SecurityLevel,
		SecurityUsername: config.SecurityUsername,
		AuthProtocol:     config.AuthProtocol,
		AuthPassword:     config.AuthPassword,
		PrivProtocol:     config.PrivProtocol,
		PrivPassword:     config.PrivPassword,
	}

	if _, err := a.mibDB.SaveHost(hostConfig); err != nil {
		a.logError(fmt.Sprintf("Failed to persist host usage: %v", err))
		return
	}

	a.hostPersistMu.Lock()
	if a.lastHostPersist == nil {
		a.lastHostPersist = make(map[string]hostPersistEntry)
	}
	a.lastHostPersist[address] = hostPersistEntry{
		signature: sig,
		savedAt:   now,
	}
	a.hostPersistMu.Unlock()
}
