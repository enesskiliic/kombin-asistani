// Gardırop (İG-07): kategoriye göre listeleme, etiket düzenleme, silme.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/index.js';
import { CATEGORIES, categoryLabel, seasonLabel } from '../constants/vocab.js';
import { Alert, Button, EmptyState, Modal, Spinner } from '../components/common/index.jsx';
import { ClothingPhoto, TagSummary, describeItem } from '../components/wardrobe/ClothingThumb.jsx';
import TagEditor from '../components/wardrobe/TagEditor.jsx';

export default function WardrobePage() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('');
  const [editing, setEditing] = useState(null); // { item, draft }
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);

  // Tüm gardırop bir kez çekilir; filtre istemcide uygulanır (sayılar için de gerekli)
  const load = useCallback(() => {
    setError(null);
    api.listClothes().then(setItems).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const counts = useMemo(() => {
    const c = {};
    (items || []).forEach((i) => (c[i.category] = (c[i.category] || 0) + 1));
    return c;
  }, [items]);
  const visible = (items || []).filter((i) => !filter || i.category === filter);

  const openEdit = (item) => {
    setConfirmDelete(false);
    setEditing({ item, draft: { category: item.category, color: item.color, pattern: item.pattern, season: item.season } });
  };

  const save = async () => {
    setSaving(true);
    try {
      const updated = await api.updateClothing(editing.item.id, editing.draft);
      setItems((list) => list.map((i) => (i.id === updated.id ? { ...i, ...updated } : i)));
      setEditing(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      await api.deleteClothing(editing.item.id);
      setItems((list) => list.filter((i) => i.id !== editing.item.id));
      setEditing(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section>
      <div className="page-head">
        <h1 className="page-title">Gardırobum</h1>
        <Link to="/kiyafet-ekle" className="btn btn-primary">+ Kıyafet ekle</Link>
      </div>

      {error && <Alert action={<Button size="sm" variant="secondary" onClick={load}>Tekrar dene</Button>}>{error}</Alert>}

      <div className="filter-tabs" role="tablist" aria-label="Kategori filtresi">
        <button role="tab" aria-selected={!filter} className={`tab ${!filter ? 'tab-on' : ''}`} onClick={() => setFilter('')}>
          Tümü <span className="count">{items?.length ?? 0}</span>
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.value}
            role="tab"
            aria-selected={filter === c.value}
            className={`tab ${filter === c.value ? 'tab-on' : ''}`}
            onClick={() => setFilter(c.value)}
          >
            {c.label} <span className="count">{counts[c.value] || 0}</span>
          </button>
        ))}
      </div>

      {items === null && !error && <Spinner label="Gardırop yükleniyor…" />}

      {items?.length === 0 && (
        <EmptyState
          icon="🧺"
          title="Gardırobun henüz boş"
          action={<Link to="/kiyafet-ekle" className="btn btn-primary">İlk kıyafetini ekle</Link>}
        >
          Kıyafetlerinin fotoğraflarını yükle; tür, renk ve deseni sistem tahmin etsin, sen yalnızca onayla.
          Kombin önerisi için en az bir üst giyim, bir alt giyim ve bir ayakkabı gerekir.
        </EmptyState>
      )}

      {items?.length > 0 && visible.length === 0 && (
        <EmptyState icon="🔍" title={`${categoryLabel(filter)} kategorisinde kıyafet yok`} />
      )}

      <ul className="cloth-grid">
        {visible.map((item) => (
          <li key={item.id}>
            <button className="cloth-card" onClick={() => openEdit(item)} aria-label={`${describeItem(item)} — düzenle`}>
              <ClothingPhoto item={item} />
              <div className="cloth-meta">
                <strong>{categoryLabel(item.category)}</strong>
                <TagSummary item={item} />
                <span className="small muted">{seasonLabel(item.season)}</span>
              </div>
            </button>
          </li>
        ))}
      </ul>

      {editing && (
        <Modal
          title="Kıyafeti düzenle"
          onClose={() => !saving && setEditing(null)}
          footer={
            confirmDelete ? (
              <>
                <span className="small">Bu kıyafet ve fotoğrafı silinsin mi?</span>
                <Button variant="secondary" onClick={() => setConfirmDelete(false)} disabled={saving}>Vazgeç</Button>
                <Button variant="danger" onClick={remove} loading={saving}>Evet, sil</Button>
              </>
            ) : (
              <>
                <Button variant="ghost-danger" onClick={() => setConfirmDelete(true)} disabled={saving}>Sil</Button>
                <span className="spacer" />
                <Button variant="secondary" onClick={() => setEditing(null)} disabled={saving}>İptal</Button>
                <Button onClick={save} loading={saving}>Kaydet</Button>
              </>
            )
          }
        >
          <div className="edit-layout">
            <ClothingPhoto item={editing.item} className="edit-photo" />
            <TagEditor
              idPrefix="edit"
              value={editing.draft}
              onChange={(draft) => setEditing((e) => ({ ...e, draft }))}
            />
          </div>
        </Modal>
      )}
    </section>
  );
}
