import json

with open(r'd:\Projects\ledger-reel\full-stack\db\hollywood_imported.json', 'r', encoding='utf-8') as f:
    items = json.load(f)

lines = []
lines.append('export const REAL_HOLLYWOOD_MOVIES: TrackerItem[] = [')
for item in items:
    lines.append('  {')
    lines.append(f"    id: {item['id']},")
    lines.append(f"    title: {json.dumps(item['title'])},")
    lines.append(f"    type: {json.dumps(item['type'])},")
    lines.append(f"    catalog: {json.dumps(item['catalog'])},")
    lines.append("    format: 'Movie',")
    lines.append("    region: 'Non-Indian',")
    lines.append(f"    industry: {json.dumps(item['industry'])},")
    lines.append(f"    language: {json.dumps(item['language'])},")
    lines.append("    status: 'Completed',")
    lines.append(f"    releaseYear: {item['releaseYear']},")
    lines.append(f"    releaseStatus: {json.dumps(item['releaseStatus'])},")
    lines.append("    availability: 'Available',")
    lines.append("    epW: 1,")
    lines.append("    epT: 1,")
    lines.append("    rating: 8,")
    lines.append(f"    completedDate: {json.dumps(item['completedDate'])},")
    lines.append(f"    startedDate: {json.dumps(item['startedDate'])},")
    lines.append(f"    addedDate: {json.dumps(item['addedDate'])},")
    lines.append("    rewatchCount: 1,")
    if item['franchise']:
        lines.append(f"    franchise: {json.dumps(item['franchise'])},")
    if item['notes']:
        lines.append(f"    notes: {json.dumps(item['notes'])},")
    lines.append("    seasons: [],")
    lines.append('  },')
lines.append('];')

ts_code = '\n'.join(lines)
with open(r'd:\Projects\ledger-reel\full-stack\db\hollywood_ts.ts', 'w', encoding='utf-8') as f:
    f.write(ts_code)
print(f'Wrote {len(items)} items to hollywood_ts.ts')

