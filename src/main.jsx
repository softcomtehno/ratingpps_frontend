import React from 'react'
import ReactDOM from 'react-dom/client'
import './design-system/tokens.css'
import './design-system/components.css'
import './design-system/page.css'
import './css/App.css'
import "./css/NavBar.css"
import './css/Wellcome.css'
import "./css/Home.css"
import "./css/Educational.css"
import "./css/PrivateOffice.css"
import "./css/Table.css"
import "./css/Select.css"
import "./css/Admin.css"
import "./css/userInfo.css"
import App from './App.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
	<React.StrictMode>
		<App />
	</React.StrictMode>
)