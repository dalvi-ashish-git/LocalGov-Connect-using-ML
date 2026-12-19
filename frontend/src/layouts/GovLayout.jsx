import { Outlet, Navigate } from 'react-router-dom';
import { useState } from 'react';
import { getCurrentUser, getToken } from '../api/client.js';
import { TopAppBar, PageContentPane, SideNavigationRail } from '../components/components.js';

function GovLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const toggleNavigationDrawer = () => {
    setDrawerOpen((prev) => !prev);
  };

  const token = getToken();
  const user = getCurrentUser();

  if (!token || !user || user.user_type !== 'gov') {
    return <Navigate to="/gov/login" replace />;
  }

  return (
    <>
      <TopAppBar isDrawerOpen={drawerOpen} onMenuClick={toggleNavigationDrawer} />
      <SideNavigationRail isDrawerOpen={drawerOpen} onMenuClick={toggleNavigationDrawer} userType="gov" />
      <PageContentPane>
        <Outlet />
      </PageContentPane>
    </>
  );
}

export default GovLayout;
