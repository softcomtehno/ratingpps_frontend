import React from 'react'
import ReactDOM from 'react-dom/client'
import './design-system/tokens.css'
import './design-system/base.css'
import './design-system/components.css'
import './design-system/page.css'
import './design-system/mobile.css'
import App from './App.jsx'
import { applyTheme, getInitialTheme } from './services/theme'

// Применяем тему до первого рендера, чтобы страница не мигала светлой.
applyTheme(getInitialTheme())

ReactDOM.createRoot(document.getElementById('root')).render(
	<React.StrictMode>
		<App />
	</React.StrictMode>
)