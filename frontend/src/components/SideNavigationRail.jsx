import './TopAppBar.css';
import './SideNavigationRail.css';
import { NavLink } from 'react-router-dom';
import { govTabs, citizenTabs } from '../utils/navTabs.js';

function SideNavigationRail({isDrawerOpen, onMenuClick, userType = 'gov'}) {
  return (
    <div className="side-nav-rail"> 
      <div className="nav-container">
        <md-icon-button
          id="nav-menu"
          title={isDrawerOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-label="Close navigation menu"
          aria-label-selected="Open navigation menu"
          className="menu-button"
          toggle
          selected={!isDrawerOpen}
          onClick={onMenuClick}>
          <md-icon slot="selected">menu</md-icon>
          <md-icon>menu_open</md-icon>
        </md-icon-button>
        {(userType === 'citizen' ? citizenTabs : govTabs).map(tab => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <md-icon>{tab.icon}</md-icon>
            <span>{tab.label}</span>
            <md-ripple class="unbounded"></md-ripple>
          </NavLink>
        ))}
      </div>
    </div>
  );
}

export default SideNavigationRail;
