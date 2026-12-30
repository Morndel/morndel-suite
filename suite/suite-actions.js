,
act_suite_switcher(event,_a){if(typeof window.__openMorndelSuiteSwitcher==='function')window.__openMorndelSuiteSwitcher();},
act_suite_launch(event,_a){if(typeof window.__launchMorndelSuiteApp==='function')window.__launchMorndelSuiteApp(_a[0]);},
act_suite_mesh_sync(event,_a){if(typeof window.__broadcastMorndelSuitePrefs==='function')window.__broadcastMorndelSuitePrefs();},
act_suite_games_fs(event,_a){if(typeof toggleGamesFullScreen==='function')toggleGamesFullScreen(true,_a[0]||'');},
act_suite_reset_reg(event,_a){if(typeof openNeuroRegulatorModal==='function')openNeuroRegulatorModal(_a[0]||'sigh');},
act_suite_studio_export(event,_a){if(typeof window.__exportMorndelStudioBundle==='function')window.__exportMorndelStudioBundle();}