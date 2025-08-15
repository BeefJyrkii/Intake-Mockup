import React, { useMemo, useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

type Category = {
  id: string;
  name: string;
  code: string; // short prefix for display, e.g., PT
  start: number;
  end: number;
};

type Seller = { id: string; name: string };

type IntakeRecord = {
  id: string; // e.g., PT-2000
  categoryId: string;
  number: number;
  sellerId: string;
  sellerName: string;
  itemName: string;
  description?: string;
  condition?: string;
  quantity: number;
  location?: string; // Replaces cost
  reference?: string; // Replaces estimatedValue
  notes?: string;
  photos?: string[]; // base64 preview URLs (mock only)
  createdAt: string;
};

const DEFAULT_CATEGORIES: Category[] = [
  { id: "big-industrial", name: "Big Industrial", code: "BI", start: 500, end: 799 },
  { id: "commercial-kitchen", name: "Commercial Kitchen", code: "CK", start: 800, end: 999 },
  { id: "outside", name: "Outside", code: "OC", start: 1000, end: 1299 },
  { id: "general-industrial", name: "General Industrial", code: "GI", start: 1300, end: 1999 },
  { id: "power-tools", name: "Power Tools", code: "PT", start: 2000, end: 2499 },
  { id: "hand-tools", name: "Hand Tools", code: "HT", start: 2500, end: 2999 },
  { id: "tires", name: "Tires", code: "TR", start: 3000, end: 3199 },
  { id: "automotive", name: "Automotive", code: "AU", start: 3200, end: 3399 },
  { id: "lighting", name: "Lighting", code: "LG", start: 3400, end: 3699 },
  { id: "appliances", name: "Appliances", code: "AP", start: 3700, end: 3899 },
  { id: "furniture", name: "Furniture", code: "FU", start: 3900, end: 4099 },
  { id: "misc-industrial", name: "Miscellaneous Industrial", code: "MI", start: 4100, end: 4599 },
  { id: "jewellery", name: "Jewellery", code: "JW", start: 4600, end: 4699 },
  { id: "collectibles", name: "Collectibles", code: "CL", start: 4700, end: 4899 },
  { id: "electronics", name: "Electronics", code: "EL", start: 4900, end: 5099 },
  { id: "sports", name: "Sports", code: "SP", start: 5100, end: 5299 },
  { id: "clothing", name: "Clothing", code: "CG", start: 5300, end: 5499 },
  { id: "toys", name: "Toys", code: "TY", start: 5500, end: 5699 },
  { id: "misc", name: "Miscellaneous", code: "MS", start: 5700, end: 5999 },
];

const DEFAULT_SELLERS: Seller[] = [
  { id: "s1", name: "Regal Auctions" },
  { id: "s2", name: "ABC Liquidators" },
  { id: "s3", name: "Gov't Surplus" },
  { id: "s4", name: "Consignment – Jones" },
];

const LS_USED_NUMBERS = "intake_mockup_used_numbers_v3"; // Map<categoryId, number[]>
const LS_INTAKES = "intake_mockup_records_v3";

function useLocalStorage<T>(key: string, initial: T) {
  const [state, setState] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }, [key, state]);
  return [state, setState] as const;
}

export default function App() {
  const [categories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [sellers, setSellers] = useState<Seller[]>(DEFAULT_SELLERS);
  const [usedNumbers, setUsedNumbers] = useLocalStorage<Record<string, number[]>>(
    LS_USED_NUMBERS,
    {}
  );
  const [intakes, setIntakes] = useLocalStorage<IntakeRecord[]>(LS_INTAKES, []);

  // Step state
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Form state: Step 1
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [selectedSellerId, setSelectedSellerId] = useState<string>("");
  const [customSeller, setCustomSeller] = useState<string>("");

  const customSellerActive = selectedSellerId === "custom";

  // Computed next available number for chosen category
  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId) || null,
    [categories, selectedCategoryId]
  );

  const nextAvailableNumber = useMemo(() => {
    if (!selectedCategory) return undefined;
    const used = new Set(usedNumbers[selectedCategory.id] || []);
    for (let n = selectedCategory.start; n <= selectedCategory.end; n++) {
      if (!used.has(n)) return n;
    }
    return null; // exhausted
  }, [selectedCategory, usedNumbers]);

  const intakeId = useMemo(() => {
    if (!selectedCategory || !nextAvailableNumber) return "";
    return `${selectedCategory.code}-${nextAvailableNumber}`;
  }, [selectedCategory, nextAvailableNumber]);

  // Step 2 fields
  const [itemName, setItemName] = useState("");
  const [description, setDescription] = useState("");
  const [condition, setCondition] = useState("Working Condition Confirmed");
  const [quantity, setQuantity] = useState(1);
  const [location, setLocation] = useState<string>("");
  const [reference, setReference] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sellerName = useMemo(() => {
    if (customSellerActive) return customSeller.trim();
    return sellers.find((s) => s.id === selectedSellerId)?.name || "";
  }, [sellers, selectedSellerId, customSellerActive, customSeller]);

  // Simple toast
  const [toast, setToast] = useState<string>("");
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  function resetStep2() {
    setItemName("");
    setDescription("");
    setCondition("Working Condition Confirmed");
    setQuantity(1);
    setLocation("");
    setReference("");
    setNotes("");
    setPhotos([]);
  }

  function handleContinue() {
    if (!selectedCategory) return;
    if (!selectedSellerId) return;
    if (customSellerActive && !customSeller.trim()) {
      setToast("Enter a seller name.");
      return;
    }
    if (nextAvailableNumber === null) {
      setToast("Number range exhausted for this category.");
      return;
    }
    setStep(2);
  }

  function onPickPhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const readers = files.map(
      (f) =>
        new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result));
          r.onerror = () => reject(r.error);
          r.readAsDataURL(f);
        })
    );
    Promise.all(readers)
      .then((imgs) => setPhotos((prev) => [...imgs, ...prev].slice(0, 12)))
      .catch(() => setToast("Failed to load one or more images."));
  }

  function saveIntake() {
    if (!selectedCategory || !selectedSellerId || !nextAvailableNumber) return;
    if (customSellerActive && !customSeller.trim()) {
      setToast("Enter a seller name.");
      return;
    }
    if (!itemName.trim()) {
      setToast("Item name is required.");
      return;
    }

    // If custom seller provided, persist it for future picks (mock behavior)
    if (customSellerActive && customSeller.trim()) {
      const exists = sellers.some((s) => s.name.toLowerCase() === customSeller.trim().toLowerCase());
      if (!exists) {
        const newSeller: Seller = { id: `s_${Date.now()}`, name: customSeller.trim() };
        setSellers((prev) => [newSeller, ...prev]);
      }
    }

    // Register the number as used
    setUsedNumbers((prev) => {
      const list = new Set(prev[selectedCategory.id] || []);
      list.add(nextAvailableNumber);
      return { ...prev, [selectedCategory.id]: Array.from(list).sort((a, b) => a - b) };
    });

    const record: IntakeRecord = {
      id: intakeId,
      categoryId: selectedCategory.id,
      number: nextAvailableNumber,
      sellerId: selectedSellerId,
      sellerName,
      itemName: itemName.trim(),
      description: description.trim() || undefined,
      condition,
      quantity: Number.isFinite(quantity) ? quantity : 1,
      location: location.trim() || undefined,
      reference: reference.trim() || undefined,
      notes: notes.trim() || undefined,
      photos: photos.length ? photos : undefined,
      createdAt: new Date().toISOString(),
    };

    setIntakes((prev) => [record, ...prev]);
    setToast(`Saved ${record.id}`);
    resetStep2();
    setStep(3);
  }

  function startNewIntake() {
    setSelectedCategoryId("");
    setSelectedSellerId("");
    setCustomSeller("");
    resetStep2();
    setStep(1);
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 p-6">
      <div className="max-w-5xl mx-auto">
        <header className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight">Intake System Mockup</h1>
          <p className="text-sm text-neutral-600 mt-1">Category-based numbering with automatic next-available assignment.</p>
        </header>

        {/* Steps */}
        <nav className="flex gap-2 mb-6 text-sm">
          {[1, 2, 3].map((s) => (
            <div key={s} className={`px-3 py-1 rounded-full border ${step === s ? "bg-black text-white border-black" : "bg-white text-neutral-700"}`}>
              {s === 1 && "1. Choose"}
              {s === 2 && "2. Item Details"}
              {s === 3 && "3. Done"}
            </div>
          ))}
        </nav>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.section
              key="step1"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="grid md:grid-cols-3 gap-6"
            >
              <div className="md:col-span-2 space-y-4">
                <div className="bg-white rounded-2xl shadow p-4">
                  <h2 className="font-semibold mb-3">Select Category</h2>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {categories.map((c) => {
                      const chosen = selectedCategoryId === c.id;
                      return (
                        <button
                          key={c.id}
                          onClick={() => setSelectedCategoryId(c.id)}
                          className={`border rounded-xl p-3 text-left hover:shadow transition ${chosen ? "border-black ring-2 ring-black" : "border-neutral-300 bg-white"}`}
                          aria-pressed={chosen}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium">{c.name}</span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-neutral-100 border">{c.code}</span>
                          </div>
                          <div className="text-xs text-neutral-600">Range: {c.start}–{c.end}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white rounded-2xl shadow p-4">
                  <h2 className="font-semibold mb-3">Select Seller</h2>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {sellers.map((s) => {
                      const chosen = selectedSellerId === s.id;
                      return (
                        <button
                          key={s.id}
                          onClick={() => setSelectedSellerId(s.id)}
                          className={`border rounded-xl p-3 text-left hover:shadow transition ${chosen ? "border-black ring-2 ring-black" : "border-neutral-300 bg-white"}`}
                          aria-pressed={chosen}
                        >
                          <div className="font-medium">{s.name}</div>
                        </button>
                      );
                    })}

                    {/* Custom seller option */}
                    <button
                      onClick={() => setSelectedSellerId("custom")}
                      className={`border rounded-xl p-3 text-left hover:shadow transition ${customSellerActive ? "border-black ring-2 ring-black" : "border-dashed border-neutral-300 bg-white"}`}
                    >
                      <div className="font-medium">+ Enter Seller Name</div>
                      <div className="text-xs text-neutral-600 mt-1">Type a custom seller</div>
                    </button>
                  </div>

                  {customSellerActive && (
                    <div className="mt-3">
                      <label className="text-sm">Seller Name</label>
                      <input
                        className="mt-1 w-full border rounded-lg p-2"
                        placeholder="e.g., Smith Liquidations"
                        value={customSeller}
                        onChange={(e) => setCustomSeller(e.target.value)}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-white rounded-2xl shadow p-4">
                  <h3 className="font-semibold mb-3">Preview</h3>
                  {!selectedCategory && <p className="text-sm text-neutral-600">Choose a category to see the next available number.</p>}
                  {selectedCategory && (
                    <div className="space-y-2">
                      <div className="text-sm">Category: <span className="font-medium">{selectedCategory.name}</span></div>
                      <div className="text-sm">Seller: <span className="font-medium">{sellerName || "—"}</span></div>
                      <div className="pt-2">
                        {nextAvailableNumber === null ? (
                          <span className="text-red-600 text-sm">Range exhausted. Adjust category range or free numbers.</span>
                        ) : nextAvailableNumber === undefined ? (
                          <span className="text-neutral-600 text-sm">Select seller to continue.</span>
                        ) : (
                          <div className="text-sm">Assigned ID:
                            <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-full border bg-neutral-50">
                              <span className="text-xs text-neutral-600">Intake ID</span>
                              <span className="font-semibold">{intakeId}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={handleContinue}
                    disabled={!selectedCategory || !selectedSellerId || nextAvailableNumber == null || (customSellerActive && !customSeller.trim())}
                    className="flex-1 bg-black text-white rounded-xl py-2.5 disabled:opacity-40"
                  >
                    Continue
                  </button>
                  <button
                    onClick={() => {
                      setSelectedCategoryId("");
                      setSelectedSellerId("");
                      setCustomSeller("");
                    }}
                    className="flex-1 border rounded-xl py-2.5"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </motion.section>
          )}

          {step === 2 && (
            <motion.section
              key="step2"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="grid md:grid-cols-3 gap-6"
            >
              <div className="md:col-span-2 space-y-4">
                <div className="bg-white rounded-2xl shadow p-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-semibold">Item Details</h2>
                    <div className="text-xs px-3 py-1 rounded-full border bg-neutral-50">{intakeId}</div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4 mt-4">
                    <div>
                      <label className="text-sm">Item Name</label>
                      <input className="mt-1 w-full border rounded-lg p-2" placeholder="e.g., DeWalt Circular Saw" value={itemName} onChange={(e) => setItemName(e.target.value)} />
                    </div>
                    <div>
                      <label className="text-sm">Condition</label>
                      <select className="mt-1 w-full border rounded-lg p-2" value={condition} onChange={(e) => setCondition(e.target.value)}>
                        <option>Working Condition Confirmed</option>
                        <option>Not Tested</option>
                        <option>May Require Repair</option>
                        <option>Not Working</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-sm">Quantity</label>
                      <input type="number" min={1} className="mt-1 w-full border rounded-lg p-2" value={quantity} onChange={(e) => setQuantity(parseInt(e.target.value || "1", 10))} />
                    </div>
                    <div>
                      <label className="text-sm">Seller</label>
                      <input className="mt-1 w-full border rounded-lg p-2 bg-neutral-100" value={sellerName} readOnly />
                    </div>
                    <div>
                      <label className="text-sm">Location</label>
                      <input className="mt-1 w-full border rounded-lg p-2" placeholder="e.g., Aisle 3, Shelf B, Bin 12" value={location} onChange={(e) => setLocation(e.target.value)} />
                    </div>
                    <div>
                      <label className="text-sm">Reference</label>
                      <input className="mt-1 w-full border rounded-lg p-2" placeholder="e.g., PO #123, Pallet #7, Manifest ID" value={reference} onChange={(e) => setReference(e.target.value)} />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-sm">Description</label>
                      <textarea className="mt-1 w-full border rounded-lg p-2 min-h-[80px]" placeholder="Specs, model numbers, defects, accessories…" value={description} onChange={(e) => setDescription(e.target.value)} />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-sm">Notes (internal)</label>
                      <textarea className="mt-1 w-full border rounded-lg p-2 min-h-[60px]" placeholder="Hold for buyer, rush intake, etc." value={notes} onChange={(e) => setNotes(e.target.value)} />
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold">Photos</h3>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 border rounded-xl px-3 py-2 hover:shadow"
                        title="Add photos"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3l2-3h8l2 3h3a2 2 0 0 1 2 2z"/>
                          <circle cx="12" cy="13" r="4"/>
                        </svg>
                        <span>Add Photos</span>
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        multiple
                        className="hidden"
                        onChange={onPickPhotos}
                      />
                    </div>
                    {photos.length > 0 ? (
                      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 mt-3">
                        {photos.map((src, idx) => (
                          <div key={idx} className="relative">
                            <img src={src} alt={`photo-${idx}`} className="w-full h-24 object-cover rounded-lg border" />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-neutral-600 mt-2">No photos yet.</p>
                    )}
                  </div>

                  <div className="flex gap-3 mt-4">
                    <button onClick={() => setStep(1)} className="flex-1 border rounded-xl py-2.5">Back</button>
                    <button onClick={saveIntake} className="flex-1 bg-black text-white rounded-xl py-2.5">Save Intake</button>
                  </div>
                </div>
              </div>

              <aside className="space-y-4">
                <div className="bg-white rounded-2xl shadow p-4">
                  <h3 className="font-semibold mb-2">Category</h3>
                  <div className="text-sm">{selectedCategory?.name} <span className="text-neutral-500">({selectedCategory?.code})</span></div>
                  <div className="text-xs text-neutral-600">Range: {selectedCategory?.start}–{selectedCategory?.end}</div>
                  <div className="mt-3 text-sm">Next #: <span className="font-semibold">{nextAvailableNumber}</span></div>
                </div>

                <div className="bg-white rounded-2xl shadow p-4">
                  <h3 className="font-semibold mb-2">What happens on Save</h3>
                  <ul className="list-disc pl-5 text-sm text-neutral-700 space-y-1">
                    <li>Assigns <span className="font-medium">{intakeId}</span> and marks number as used.</li>
                    <li>Stores record locally (mock DB via localStorage).</li>
                    <li>Returns to a confirmation screen.</li>
                  </ul>
                </div>
              </aside>
            </motion.section>
          )}

          {step === 3 && (
            <motion.section
              key="step3"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-4"
            >
              <div className="bg-white rounded-2xl shadow p-6 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold">Intake Saved</h2>
                  <p className="text-sm text-neutral-600 mt-1">Record stored locally for demo purposes.</p>
                </div>
                <div className="text-xs px-3 py-1 rounded-full border bg-neutral-50">Last: {intakes[0]?.id || "—"}</div>
              </div>

              <div className="bg-white rounded-2xl shadow p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">Recent Intakes</h3>
                  <button onClick={startNewIntake} className="bg-black text-white rounded-xl px-3 py-2">New Intake</button>
                </div>
                {intakes.length === 0 ? (
                  <div className="text-sm text-neutral-600">No intakes yet.</div>
                ) : (
                  <div className="overflow-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left border-b">
                          <th className="py-2 pr-3">Intake ID</th>
                          <th className="py-2 pr-3">Category</th>
                          <th className="py-2 pr-3">Seller</th>
                          <th className="py-2 pr-3">Item</th>
                          <th className="py-2 pr-3">Qty</th>
                          <th className="py-2 pr-3">Location</th>
                          <th className="py-2 pr-3">Created</th>
                        </tr>
                      </thead>
                      <tbody>
                        {intakes.map((r) => {
                          const cat = categories.find((c) => c.id === r.categoryId);
                          return (
                            <tr key={r.id} className="border-b last:border-b-0">
                              <td className="py-2 pr-3 font-medium">{r.id}</td>
                              <td className="py-2 pr-3">{cat?.name || r.categoryId}</td>
                              <td className="py-2 pr-3">{r.sellerName}</td>
                              <td className="py-2 pr-3">{r.itemName}</td>
                              <td className="py-2 pr-3">{r.quantity}</td>
                              <td className="py-2 pr-3">{r.location || "—"}</td>
                              <td className="py-2 pr-3">{new Date(r.createdAt).toLocaleString()}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {!!toast && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2">
            <div className="bg-black text-white text-sm px-3 py-2 rounded-full shadow-lg">{toast}</div>
          </div>
        )}
      </div>
    </div>
  );
}
