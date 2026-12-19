import { Outlet, Navigate } from 'react-router-dom';
import { useState } from 'react';
import { getCurrentUser, getToken } from '../api/client.js';
import {
  TopAppBar,
  ModalScrim,
  BottomAppBar,
  PageContentPane,
  SideNavigationRail,
  ModalNavigationDrawer,
} from '../components/components.js';

function CitizenLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const toggleNavigationDrawer = () => {
    setDrawerOpen((prev) => !prev);
  };

  const token = getToken();
  const user = getCurrentUser();

  if (!token || !user || user.user_type !== 'citizen') {
    return <Navigate to="/citizen/login" replace />;
  }

  return (
    <>
      <TopAppBar isDrawerOpen={drawerOpen} onMenuClick={toggleNavigationDrawer} />
      <SideNavigationRail isDrawerOpen={drawerOpen} onMenuClick={toggleNavigationDrawer} userType="citizen" />
      <ModalScrim isDrawerOpen={drawerOpen} onScrimClick={toggleNavigationDrawer} />
      <ModalNavigationDrawer isDrawerOpen={drawerOpen} />
      <PageContentPane>
        <Outlet />
      </PageContentPane>
      <BottomAppBar />
    </>
  );
}

export default CitizenLayout;
