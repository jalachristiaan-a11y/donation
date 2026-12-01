import fs from 'fs';

function replaceHeader(filePath, activeName) {
    let content = fs.readFileSync(filePath, 'utf8');

    // Add import if not present
    if (!content.includes("import AppNavbar from '@/Components/AppNavbar';")) {
        content = "import AppNavbar from '@/Components/AppNavbar';\n" + content;
    }

    // Replace <header ... </header> with <AppNavbar active="..." />
    content = content.replace(/<header[\s\S]*?<\/header>/, `<AppNavbar active="${activeName}" />`);

    // Remove bottom navigation if present on inner pages (since user wants navbar above)
    // "just delete the dashboard instead in below make it a nav bar"
    // Also remove any bottom docks so all navigation happens through the top navbar!
    // But let's check what user said: "I want a navbar like that in the landing page and also in the insides like all of it make it the design like that. The inventory,donors,distrubute,recipients, categories and home just delete the dashboard instead in below make it a nav bar. Make it all responsive. Make sure it all function well."
    
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated ${filePath}`);
}

replaceHeader('resources/js/Pages/Welcome.tsx', 'home');
replaceHeader('resources/js/Pages/Inventory/Index.tsx', 'inventory');
replaceHeader('resources/js/Pages/Donors/Index.tsx', 'donors');
replaceHeader('resources/js/Pages/Distributions/Index.tsx', 'distribute');
replaceHeader('resources/js/Pages/Recipients/Index.tsx', 'recipients');
replaceHeader('resources/js/Pages/Categories/Index.tsx', 'categories');
