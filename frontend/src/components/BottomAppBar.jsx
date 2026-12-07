import './BottomAppBar.css';
import { NavLink } from 'react-router-dom';
import { citizenTabs } from '../utils/navTabs.js';

function BottomAppBar() {
  return (
    <div className="bottom-app-bar">
      <div className="nav-container">
        {citizenTabs.map(tab => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <md-icon>{tab.icon}</md-icon>
            <span>{tab.label}</span>
          </NavLink>
        ))}
      </div>
    </div>
  );
}

export default BottomAppBar;
