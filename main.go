package main

import (
	"embed"
	"log"

	"github.com/wailsapp/wails/v3/pkg/application"

	"mib-to-the-future/backend/app"
	"mib-to-the-future/backend/services"
)

//go:embed all:frontend/dist
var assets embed.FS

func main() {
	applicationSvc := app.NewApp()
	sys := &services.System{}
	loggerSvc := &services.Logger{}

	wailsApp := application.New(application.Options{
		Name:        "MIB to the Future",
		Description: "Desktop application for monitoring and managing network devices using SNMP",
		Services: []application.Service{
			application.NewService(applicationSvc),
			application.NewService(sys),
			application.NewService(loggerSvc),
		},
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(assets),
		},
		Mac: application.MacOptions{
			ApplicationShouldTerminateAfterLastWindowClosed: true,
		},
	})

	applicationSvc.SetWailsApp(wailsApp)
	loggerSvc.SetWailsApp(wailsApp)

	wailsApp.Window.NewWithOptions(application.WebviewWindowOptions{
		Title: "MIB to the Future",
		URL:   "/",
	})

	if err := wailsApp.Run(); err != nil {
		log.Fatal(err)
	}
}
