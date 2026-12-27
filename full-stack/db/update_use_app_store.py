import os
import re

ts_file_path = r'd:\Projects\ledger-reel\full-stack\db\hollywood_ts.ts'
with open(ts_file_path, 'r', encoding='utf-8') as f:
    hollywood_ts = f.read().strip()

target_files = [
    r'd:\Projects\ledger-reel-frontend\src\data\store\useAppStore.ts',
    r'd:\Projects\ledger-reel\full-stack\frontend\src\data\store\useAppStore.ts'
]

for p in target_files:
    if not os.path.exists(p):
        print(f"Skipping {p}: not found")
        continue

    with open(p, 'r', encoding='utf-8') as f:
        content = f.read()

    # If REAL_HOLLYWOOD_MOVIES already present, remove old definition
    if 'export const REAL_HOLLYWOOD_MOVIES' in content:
        content = re.sub(r'export const REAL_HOLLYWOOD_MOVIES: TrackerItem\[\] = \[[\s\S]*?\n\];\n', '', content)

    # Find NON_INDIAN_TRACKER
    pattern = r'(export const NON_INDIAN_TRACKER: TrackerItem\[\] = \[[\s\S]*?)(\{\s*id:\s*7,\s*title:\s*[\'"]Interstellar[\'"][\s\S]*?\{\s*id:\s*17,\s*title:\s*[\'"]The Batman Part II[\'"][\s\S]*?\},?\s*)(\];)'
    
    match = re.search(pattern, content)
    if match:
        replacement = r'\1...REAL_HOLLYWOOD_MOVIES,\n' + r'\3'
        new_content = content[:match.start()] + hollywood_ts + '\n\n' + re.sub(pattern, replacement, content[match.start():])
        with open(p, 'w', encoding='utf-8') as f:
            f.write(new_content)
        print(f"Updated {p} successfully!")
    else:
        # Check if already replaced
        if '...REAL_HOLLYWOOD_MOVIES' in content:
            print(f"Already updated in {p}")
        else:
            print(f"Pattern did not match in {p}. Searching for Interstellar...")
            idx = content.find('Interstellar')
            print(f"Interstellar index: {idx}")

