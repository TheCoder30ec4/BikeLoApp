import os
import re

directory = "/Users/chaduvulavarun/Documents/BikeLOApp/BikeloApp/app"

for root, _, files in os.walk(directory):
    for file in files:
        if not (file.endswith(".tsx") or file.endswith(".ts")):
            continue
            
        filepath = os.path.join(root, file)
        with open(filepath, "r") as f:
            content = f.read()
            
        # Check if SafeAreaView is imported from react-native
        # This regex looks for SafeAreaView inside a react-native import block
        if "SafeAreaView" in content and "react-native" in content:
            # We will just do a simpler search:
            # Does it have `SafeAreaView`? 
            # If so, remove `SafeAreaView,` or `SafeAreaView` from the react-native import block.
            
            # Simple approach: find "SafeAreaView," and replace with ""
            if "import { SafeAreaView } from 'react-native-safe-area-context';" in content:
                continue

            # It could be 'SafeAreaView,' or 'SafeAreaView\n'
            new_content = re.sub(r'\bSafeAreaView,\s*', '', content)
            new_content = re.sub(r'\bSafeAreaView\b\s*}', '}', new_content)
            
            # Now we add the new import right after the react-native import
            if new_content != content:
                # Add the new import at the top
                # find first import
                new_import = "import { SafeAreaView } from 'react-native-safe-area-context';\n"
                lines = new_content.split('\n')
                for i, line in enumerate(lines):
                    if line.startswith("import"):
                        lines.insert(i, new_import)
                        break
                
                with open(filepath, "w") as f:
                    f.write('\n'.join(lines))
                print(f"Updated {filepath}")

