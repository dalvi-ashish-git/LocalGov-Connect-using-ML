import { Outlet } from 'react-router-dom';
import { useState } from 'react';
import { TopAppBar, PageContentPane, SideNavigationRail } from '../components/components.js';

function GovLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const toggleNavigationDrawer = () => {
    setDrawerOpen((prev) => !(prev));
  };

  return (
    <>
      <TopAppBar isDrawerOpen={drawerOpen} onMenuClick={toggleNavigationDrawer} />
      <SideNavigationRail isDrawerOpen={drawerOpen} onMenuClick={toggleNavigationDrawer} userType='gov' />
      <PageContentPane>
        <Outlet />
      </PageContentPane>
    </>
  );
}

export default GovLayout;
