import { stitch } from "@google/stitch-sdk";
import { writeFileSync, mkdirSync } from "fs";
import { join } from "path";

const PROJECT_ID = "8331279572703503603";

const SCREENS = [
  { name: "design-system", id: "asset-stub-assets-90fcb47b713b44a280b97bf95bc4f095-1776186351621" },
  { name: "login", id: "8965233d2cd5488e86eab220445be8c3" },
  { name: "signup", id: "95e97d749fe94932bd5a8e0c79f9977b" },
  { name: "buy-bikes", id: "aa94fc47cbec4b108f6ff8ef3dc4161c" },
  { name: "sell-bike", id: "7b830405fca74a5596d5a6362b65e088" },
  { name: "insurance", id: "f6eb26a3742c4acab0cb55bcf902dd70" },
  { name: "spare-parts", id: "07b3b1a0e38948d8a80a4f9300fb0fdf" },
  { name: "admin-dashboard", id: "2e679440b1584e3199f84e109d1db67b" },
  { name: "rider-home", id: "9983ec7810dc4e38b0de0ea4d68e3470" },
  { name: "admin-home", id: "f77abaa36dc14649a35ee9e7907d63a2" },
];

const DESIGNS_DIR = join(import.meta.dirname, "designs");
mkdirSync(DESIGNS_DIR, { recursive: true });

async function fetchAllScreens() {
  console.log(`Fetching project ${PROJECT_ID}...`);
  const project = stitch.project(PROJECT_ID);
  
  // First list all screens to see what we have
  console.log("Listing all screens...");
  try {
    const allScreens = await project.screens();
    console.log(`Found ${allScreens.length} screens in project`);
    for (const s of allScreens) {
      console.log(`  Screen: ${s.id} (screenId: ${s.screenId})`);
    }
  } catch(e) {
    console.log("Could not list screens:", e.message);
  }

  const results = {};

  for (const screenInfo of SCREENS) {
    console.log(`\n--- Fetching: ${screenInfo.name} (${screenInfo.id}) ---`);
    try {
      const screen = await project.getScreen(screenInfo.id);
      console.log(`  Got screen object: ${screen.id}`);
      
      // Get HTML
      try {
        const htmlUrl = await screen.getHtml();
        console.log(`  HTML URL: ${htmlUrl}`);
        
        // Download HTML
        const htmlResponse = await fetch(htmlUrl);
        const htmlContent = await htmlResponse.text();
        const htmlPath = join(DESIGNS_DIR, `${screenInfo.name}.html`);
        writeFileSync(htmlPath, htmlContent);
        console.log(`  Saved HTML to ${htmlPath}`);
        results[screenInfo.name] = { html: htmlPath };
      } catch(e) {
        console.log(`  Could not get HTML: ${e.message}`);
      }

      // Get Image
      try {
        const imageUrl = await screen.getImage();
        console.log(`  Image URL: ${imageUrl}`);
        
        // Download image
        const imgResponse = await fetch(imageUrl);
        const imgBuffer = Buffer.from(await imgResponse.arrayBuffer());
        const imgPath = join(DESIGNS_DIR, `${screenInfo.name}.png`);
        writeFileSync(imgPath, imgBuffer);
        console.log(`  Saved image to ${imgPath}`);
        if (results[screenInfo.name]) results[screenInfo.name].image = imgPath;
      } catch(e) {
        console.log(`  Could not get image: ${e.message}`);
      }
    } catch (e) {
      console.error(`  ERROR fetching ${screenInfo.name}: ${e.message}`);
    }
  }

  // Save metadata
  const metadataPath = join(import.meta.dirname, "metadata.json");
  writeFileSync(metadataPath, JSON.stringify({ projectId: PROJECT_ID, screens: results }, null, 2));
  console.log(`\nMetadata saved to ${metadataPath}`);
}

fetchAllScreens().catch(console.error);
