import React from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { Outlet } from "react-router";
import OceanScene from "../../scene/OceanScene";

const Layout: React.FC = () => (
  <div className="flex flex-col min-h-screen relative">
    <OceanScene />
    <Navbar />
    <main className="flex-1 relative z-30 flex flex-col">
      <Outlet />
    </main>
    <Footer year={new Date().getFullYear()} />
  </div>
);

export default Layout;
