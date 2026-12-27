import React, { useState, useMemo } from 'react';
import { useAppStore, MasterData } from '@data/store/useAppStore';
import { PageHead } from '@components/common/CommonUI';

interface MDSection {
  key: keyof MasterData;
  label: string;
  hint: string;
  icon: string;
}

const MASTER_DATA_SECTIONS: MDSection[] = [
  { key: 'types', label: 'Tracker Types', hint: 'Populates Type in Tracker catalog forms (e.g. Movie, Web Series, Anime)', icon: '🎬' },
  { key: 'regions', label: 'Regions', hint: 'Populates Region in Tracker forms (e.g. Indian, Non-Indian, Asian)', icon: '🌍' },
  { key: 'industries', label: 'Industries', hint: 'Populates Industry in Tracker forms (e.g. Hollywood, Tollywood, Bollywood)', icon: '🏢' },
  { key: 'languages', label: 'Languages', hint: 'Populates primary audio language across titles', icon: '🗣️' },
  { key: 'billCategories', label: 'Bill Categories', hint: 'Populates Category in Bills and Subscriptions (e.g. Broadband, OTT, DTH)', icon: '💳' },
  { key: 'gamePlatforms', label: 'Game Platforms', hint: 'Populates Platform in Games Library, Radar, and Purchase Log', icon: '🎮' },
  { key: 'genres', label: 'Game Genres', hint: 'Populates Genre in Games Library and Hype Radar', icon: '🕹️' },
];

export function MasterDataScreen() {
  const { masterData, addMDItem, deleteMDItem } = useAppStore();
  const [activeTab, setActiveTab] = useState<keyof MasterData>('types');
  const [newVal, setNewVal] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');

  const currentSection = MASTER_DATA_SECTIONS.find((s) => s.key === activeTab) || MASTER_DATA_SECTIONS[0];
  const items = masterData[activeTab] || [];

  // Filter items by search query
  const filteredItems = useMemo(() => {
    if (!searchTerm.trim()) return items;
    return items.filter((item) => item.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [items, searchTerm]);

  // Total counts across all master data
  const totalMasterValues = useMemo(() => {
    return Object.values(masterData).reduce((sum, list) => sum + (list?.length || 0), 0);
  }, [masterData]);

  const handleAdd = () => {
    const val = newVal.trim();
    if (!val) return;
    if (items.some((i) => i.toLowerCase() === val.toLowerCase())) {
      alert(`"${val}" already exists in ${currentSection.label}.`);
      return;
    }
    addMDItem(activeTab, val);
    setNewVal('');
  };

  const handleSaveEdit = (idx: number) => {
    const trimmed = editingValue.trim();
    if (!trimmed || trimmed === items[idx]) {
      setEditingIndex(null);
      return;
    }
    // Delete old and add new
    deleteMDItem(activeTab, idx);
    addMDItem(activeTab, trimmed);
    setEditingIndex(null);
    setEditingValue('');
  };

  return (
    <div className="page">
      <PageHead
        title="Master Data Dictionary"
        subtitle="Universal reference dictionary governing dropdowns, catalogs, and form options across the entire system"
      />

      {/* Summary KPI Strip */}
      <div className="kpi-grid" style={{ marginBottom: 20 }}>
        <div className="kpi-card">
          <div className="kpi-label">Active Catalogs</div>
          <div className="kpi-val">{MASTER_DATA_SECTIONS.length}</div>
          <div className="kpi-delta">Dictionaries</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Reference Values</div>
          <div className="kpi-val" style={{ color: 'var(--accent)' }}>{totalMasterValues}</div>
          <div className="kpi-delta">Dropdown options</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Current Dictionary</div>
          <div className="kpi-val" style={{ color: '#10B981', fontSize: 20, whiteSpace: 'nowrap' }}>
            {currentSection.label}
          </div>
          <div className="kpi-delta">{items.length} options active</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Form Propagation</div>
          <div className="kpi-val" style={{ color: '#F59E0B' }}>Instant</div>
          <div className="kpi-delta">Zero-restart sync</div>
        </div>
      </div>

      {/* Dictionary Section Navigation Tabs */}
      <div
        className="tab-bar"
        style={{
          display: 'flex',
          gap: 6,
          flexWrap: 'wrap',
          marginBottom: 16,
          borderBottom: '1px solid var(--border)',
          paddingBottom: 8,
        }}
      >
        {MASTER_DATA_SECTIONS.map((s) => {
          const count = masterData[s.key]?.length || 0;
          const isActive = activeTab === s.key;
          return (
            <button
              key={s.key}
              className={`chip ${isActive ? 'active' : ''}`}
              onClick={() => {
                setActiveTab(s.key);
                setSearchTerm('');
                setEditingIndex(null);
              }}
              style={{
                fontSize: 13,
                padding: '7px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span>{s.icon}</span>
              <span>{s.label}</span>
              <span
                style={{
                  fontSize: 11,
                  padding: '1px 6px',
                  borderRadius: 10,
                  background: isActive ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)',
                  fontWeight: 700,
                }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Description & Usage Guide */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 14px',
          borderRadius: 8,
          background: 'rgba(99, 102, 241, 0.06)',
          border: '1px solid rgba(99, 102, 241, 0.2)',
          fontSize: 13,
          marginBottom: 16,
        }}
      >
        <span>💡</span>
        <span style={{ color: 'var(--fg)', flex: 1 }}>{currentSection.hint}</span>
        <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>
          {items.length} {items.length === 1 ? 'entry' : 'entries'} registered
        </span>
      </div>

      {/* Add New Entry & Search Controls */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        {/* Add Field */}
        <div style={{ display: 'flex', gap: 8, flex: 1, minWidth: 280 }}>
          <input
            className="search"
            placeholder={`+ Add new ${currentSection.label.toLowerCase()} entry...`}
            value={newVal}
            onChange={(e) => setNewVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAdd();
            }}
            style={{ marginBottom: 0, flex: 1 }}
          />
          <button className="btn-add" onClick={handleAdd} style={{ whiteSpace: 'nowrap' }}>
            + Add Option
          </button>
        </div>

        {/* Filter Input */}
        <div style={{ minWidth: 200 }}>
          <input
            className="search"
            placeholder={`Filter ${items.length} options...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ marginBottom: 0, width: '100%' }}
          />
        </div>
      </div>

      {/* Master Data Table */}
      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th style={{ width: 60 }}>#</th>
              <th>Option Value</th>
              <th>Catalog</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.length ? (
              filteredItems.map((val, idx) => {
                const originalIndex = items.indexOf(val);
                const isEditing = editingIndex === originalIndex;

                return (
                  <tr key={idx}>
                    <td className="mono" style={{ color: 'var(--muted)', fontSize: 12 }}>
                      {idx + 1}
                    </td>

                    <td>
                      {isEditing ? (
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <input
                            className="search"
                            value={editingValue}
                            onChange={(e) => setEditingValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveEdit(originalIndex);
                              if (e.key === 'Escape') setEditingIndex(null);
                            }}
                            autoFocus
                            style={{ marginBottom: 0, padding: '4px 8px', fontSize: 13 }}
                          />
                          <button
                            className="mini-btn"
                            style={{ background: '#10B981', color: '#fff', borderColor: '#10B981' }}
                            onClick={() => handleSaveEdit(originalIndex)}
                          >
                            Save
                          </button>
                          <button className="mini-btn" onClick={() => setEditingIndex(null)}>
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontWeight: 600, fontSize: 13.5 }}>{val}</span>
                        </div>
                      )}
                    </td>

                    <td>
                      <span className="badge neutral" style={{ fontSize: 11 }}>
                        {currentSection.label}
                      </span>
                    </td>

                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        {!isEditing && (
                          <button
                            className="mini-btn"
                            onClick={() => {
                              setEditingIndex(originalIndex);
                              setEditingValue(val);
                            }}
                            title="Rename this master option"
                          >
                            Edit
                          </button>
                        )}
                        <button
                          className="mini-btn"
                          style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                          onClick={() => {
                            if (confirm(`Remove "${val}" from ${currentSection.label}?`)) {
                              deleteMDItem(activeTab, originalIndex);
                            }
                          }}
                          title="Delete option from dropdown lists"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={4} className="empty" style={{ padding: '30px 0' }}>
                  {searchTerm ? `No matching options found for "${searchTerm}".` : 'No options registered yet.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
