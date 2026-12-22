import React from "react";
import { Box } from "@mui/material";
import AboutUs from "../components/AboutUs";
import ShopImages from "../components/ShopImages";
import Awards from "../components/Awards";
import Team from "../components/Team";
import SisterFirms from "../components/SisterFirms";
import BuildSequence from "../components/motion/build/BuildSequence";

const Home = () => {
  return (
    <Box>
      {/* The animated scene is the landing hero */}
      <BuildSequence />
      <Box id="about">
        <AboutUs />
      </Box>
      <Box id="team">
        <Team />
      </Box>
      <ShopImages />
      <Box id="awards">
        <Awards />
      </Box>
      <Box id="sister-firms">
        <SisterFirms />
      </Box>
    </Box>
  );
};

export default Home;
