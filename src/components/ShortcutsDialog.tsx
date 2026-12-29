import React, { useEffect, useRef, useState } from 'react';

interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

type TutorialTab = 'camera' | 'build' | 'sculpt' | 'textures' | 'shortcuts';

export const ShortcutsDialog: React.FC<ShortcutsDialogProps> = ({ open, onClose }) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [activeTab, setActiveTab] = useState<TutorialTab>('camera');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="tutorial-dialog"
      aria-labelledby="tutorial-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose();
      }}
    >
      <div className="dialog-header">
        <h1 id="tutorial-title">TileCraft 3D — Görsel Kullanım Rehberi & Kısayollar</h1>
        <form method="dialog">
          <button type="submit" value="close" className="dcc-btn" autoFocus>
            Kapat
          </button>
        </form>
      </div>

      <nav className="tut-tabs" aria-label="Rehber Bölümleri">
        {(
          [
            ['camera', '1. Kamera & Hareket'],
            ['build', '2. Karo & Düzlem'],
            ['sculpt', '3. Eğim & Vertex'],
            ['textures', '4. Doku, Işık & Export'],
            ['shortcuts', 'Tüm Kısayollar'],
          ] as [TutorialTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`tut-tab ${activeTab === id ? 'active' : ''}`}
            onClick={() => setActiveTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <div className="tut-body">
        {activeTab === 'camera' && (
          <div className="tut-section">
            <div className="tut-visual-row">
              <svg viewBox="0 0 220 130" className="tut-svg" aria-hidden="true">
                <rect x="10" y="10" width="60" height="110" rx="18" fill="#262930" stroke="#4c8bf5" strokeWidth="1.5" />
                <path d="M40 10 L40 55 M10 55 L70 55" stroke="#4c8bf5" strokeWidth="1.2" />
                <rect x="36" y="22" width="8" height="20" rx="4" fill="#facc15" />
                <path d="M41 12 C56 12 68 22 68 54 L41 54 Z" fill="rgba(76,139,245,0.35)" />
                <text x="40" y="82" textAnchor="middle" fill="#dcdfe6" fontSize="9">Sol: Çiz</text>
                <text x="40" y="96" textAnchor="middle" fill="#93bbfc" fontSize="9">Sağ: Döndür</text>
                <text x="40" y="110" textAnchor="middle" fill="#facc15" fontSize="9">Orta: Kaydır</text>

                <rect x="85" y="15" width="125" height="100" rx="4" fill="#18191c" stroke="#32363f" />
                <text x="95" y="34" fill="#dcdfe6" fontSize="10" fontWeight="bold">3B Sahne Kontrolü</text>
                <text x="95" y="52" fill="#8a909e" fontSize="9">• Sağ Sürükle: Kamerayı Döndür</text>
                <text x="95" y="68" fill="#8a909e" fontSize="9">• Orta Sürükle: Kamerayı Kaydır</text>
                <text x="95" y="84" fill="#8a909e" fontSize="9">• Tekerlek: Yaklaş / Uzaklaş</text>
                <text x="95" y="100" fill="#93bbfc" fontSize="9">• Laptop: Alt+Sol / Space+Sol</text>
              </svg>
            </div>
            <ul className="tut-list">
              <li><strong>Sol Tık:</strong> Seçili aracı uygular (karo çizme, küp koyma, silme veya vertex çekme).</li>
              <li><strong>Sağ Tık + Sürükle (veya Alt + Sol Sürükle):</strong> Kamerayı sahne etrafında 360° döndürür.</li>
              <li><strong>Orta Tuş + Sürükle (veya Space + Sol Sürükle):</strong> Kamerayı sağa/sola/yukarı/aşağı kaydırır (Pan).</li>
              <li><strong>Üst Sağ Butonlar (<code>Persp / Top / Front / Side</code>):</strong> Tek tıkla kuşbakışı veya cephe görünümüne geçer.</li>
            </ul>
          </div>
        )}

        {activeTab === 'build' && (
          <div className="tut-section">
            <div className="tut-visual-row">
              <svg viewBox="0 0 220 120" className="tut-svg" aria-hidden="true">
                <polygon points="30,85 110,105 180,75 100,55" fill="rgba(76,139,245,0.2)" stroke="#4c8bf5" strokeWidth="1.5" />
                <polygon points="30,50 110,70 180,40 100,20" fill="rgba(250,204,21,0.18)" stroke="#facc15" strokeWidth="1.5" strokeDasharray="3 2" />
                <line x1="105" y1="80" x2="105" y2="45" stroke="#facc15" strokeWidth="2" />
                <polygon points="105,39 100,48 110,48" fill="#facc15" />
                <text x="115" y="47" fill="#facc15" fontSize="9">Shift+Scroll / Q-E</text>
                <text x="35" y="112" fill="#8a909e" fontSize="9">Tab: XZ (Zemin) ↔ XY (Ön) ↔ YZ (Yan)</text>
              </svg>
            </div>
            <ul className="tut-list">
              <li><strong>Düzlem Değiştirme (<code>Tab</code> veya <code>1 / 2 / 3</code>):</strong> Zemin için <code>XZ</code>, ön duvarlar için <code>XY</code>, yan duvarlar için <code>YZ</code> kullan.</li>
              <li><strong>Kat Yüksekliği (<code>Shift + Scroll</code> veya <code>Q / E</code> / <code>↑ ↓</code>):</strong> Çizim ızgarasını yukarı/aşağı kaydırarak kat çık.</li>
              <li><strong>Sticky Modu (<code>T</code>):</strong> Düzlem değiştirmeden doğrudan mevcut duvarların ve kutuların yüzeyine yapışık karo koy!</li>
              <li><strong>Küp (<code>C</code>) & Rampa (<code>W</code>):</strong> Tek tıkla 6 yüzlü 3B blok veya eğimli blok yerleştir.</li>
              <li><strong>Geri Al / İleri Al:</strong> <code>Ctrl + Z</code> ile geri al, <code>Ctrl + Y</code> (veya <code>Ctrl+Shift+Z</code>) ile ileri al.</li>
            </ul>
          </div>
        )}

        {activeTab === 'sculpt' && (
          <div className="tut-section">
            <div className="tut-visual-row">
              <svg viewBox="0 0 220 120" className="tut-svg" aria-hidden="true">
                <polygon points="30,85 95,40 165,55 100,100" fill="#3a4559" stroke="#facc15" strokeWidth="1.5" />
                <circle cx="30" cy="85" r="4" fill="#ef4444" />
                <circle cx="95" cy="40" r="5" fill="#22c55e" />
                <circle cx="165" cy="55" r="5" fill="#3b82f6" />
                <circle cx="100" cy="100" r="4" fill="#eab308" />
                <line x1="95" y1="40" x2="95" y2="16" stroke="#22c55e" strokeWidth="2" />
                <polygon points="95,10 91,19 99,19" fill="#22c55e" />
                <text x="106" y="24" fill="#22c55e" fontSize="9">Köşeyi Sürükle!</text>
                <text x="20" y="114" fill="#8a909e" fontSize="9">V (Vertex) modu → Küreleri yukarı/aşağı sürükle</text>
              </svg>
            </div>
            <ul className="tut-list">
              <li><strong>Vertex Sculpt (<code>V</code>):</strong> Bir karoya tıkla; 4 köşede renkli küreler çıkar. Herhangi bir küreyi <strong>fareyle yukarı/aşağı sürükleyerek</strong> çatı eğimi veya rampa yap!</li>
              <li><strong>Hassas Ayar:</strong> Sürüklerken <code>Ctrl</code> basılı tutarsan `0.10` adımlarla ince ayar yapar.</li>
              <li><strong>Edit Sekmesi:</strong> Seçili karoyu <strong>Split 2×2</strong> ile 4 parçaya bölebilir, <strong>Flip Normal</strong> ile yüzünü çevirebilir veya <strong>Mirror X/Z</strong> ile simetrik kopyalayabilirsin.</li>
            </ul>
          </div>
        )}

        {activeTab === 'textures' && (
          <div className="tut-section">
            <ul className="tut-list">
              <li><strong>Assets Sekmesi:</strong> Hazır ücretsiz CC0 paketlerinden (<em>Sewer, Abandoned Cabin, Swamp Dock, Dungeon, Village, Sci-Fi</em>) birini seçip <code>Use Texture</code> veya <code>Demo Scene</code> diyebilirsin.</li>
              <li><strong>Çoklu Tile Damgası:</strong> <code>Tileset</code> sekmesinde fareyle sürükleyip <code>2×2</code> veya <code>3×2</code> alan seçerek tek tıkla 3B sahneye bas.</li>
              <li><strong>Dahili Paint Editörü:</strong> <code>Paint</code> sekmesinde doğrudan seçili tile üzerine piksel piksel çizim yap; 3B sahne anında güncellenir!</li>
              <li><strong>Işık & Fırınlama (<code>Lights</code>):</strong> Sahneye nokta ışıkları ekle ve <strong>Bake Vertex Light</strong> ile ışığı doğrudan modelin köşelerine işle.</li>
              <li><strong>Oyun Motoruna Aktarma:</strong> Üstten <strong>GLB</strong> veya <strong>OBJ</strong> butonuna basıp Godot, Unity veya Blender'a sürükle-bırak at!</li>
            </ul>
          </div>
        )}

        {activeTab === 'shortcuts' && (
          <div className="shortcuts-grid">
            <div>
              <h3>Kamera & Görünüm</h3>
              <ul>
                <li><kbd>Sağ Sürükle</kbd> Döndür (Orbit)</li>
                <li><kbd>Orta Sürükle</kbd> Kaydır (Pan)</li>
                <li><kbd>Alt+Sol</kbd> Trackpad Orbit</li>
                <li><kbd>Space+Sol</kbd> Trackpad Pan</li>
                <li><kbd>P</kbd> Perspektif / Orto</li>
              </ul>
            </div>
            <div>
              <h3>Araçlar</h3>
              <ul>
                <li><kbd>B</kbd> Karo Çiz / Damga</li>
                <li><kbd>T</kbd> Sticky Yüzeye Yapış</li>
                <li><kbd>C</kbd> 3B Küp Blok</li>
                <li><kbd>W</kbd> 3B Rampa / Kama</li>
                <li><kbd>G</kbd> Alan Doldur (Fill)</li>
                <li><kbd>X</kbd> Silgi</li>
                <li><kbd>I</kbd> Damlalık (Pick)</li>
                <li><kbd>S</kbd> Seç (+Shift Çoklu)</li>
                <li><kbd>V</kbd> Vertex Şekillendir</li>
              </ul>
            </div>
            <div>
              <h3>Düzlem & Düzen</h3>
              <ul>
                <li><kbd>Shift+Scroll</kbd> Kat Yüksekliği</li>
                <li><kbd>Q</kbd> / <kbd>E</kbd> / <kbd>↑↓</kbd> Düzlem -/+ 0.5</li>
                <li><kbd>Tab</kbd> / <kbd>1 2 3</kbd> XZ / XY / YZ</li>
                <li><kbd>R</kbd> 90° Döndür</li>
                <li><kbd>F</kbd> / <kbd>H</kbd> Yatay / Dikey Çevir</li>
                <li><kbd>Ctrl+D</kbd> Seçiliyi Çoğalt</li>
                <li><kbd>Del</kbd> Seçiliyi Sil</li>
                <li><kbd>Ctrl+Z</kbd> / <kbd>Ctrl+Y</kbd> Geri / İleri</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
};
