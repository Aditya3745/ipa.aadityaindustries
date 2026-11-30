import React, { useState, useMemo, useEffect } from 'react';
import { 
  Plus, Trash2, RotateCcw, Calculator, Scissors, Check, Layers, Box, Lock, Settings, Send,
  Users, ArrowLeftRight, HelpCircle, Shield, Info, CheckCircle2, Sparkles, Sliders, Link, Unlink
} from 'lucide-react';
import RateMasterModal from './RateMasterModal';
import CuttingWhatsAppShareModal from './CuttingWhatsAppShareModal';
import { getCachedRateMaster, fetchMasterRates } from '../../../utils/rateSettingsService';

const COLOR_PALETTE = [
  ["#9FE1CB", "#0F6E56", "#04342C"],
  ["#CECBF6", "#534AB7", "#26215C"],
  ["#F5C4B3", "#993C1D", "#4A1B0C"],
  ["#FAC775", "#854F0B", "#412402"],
  ["#B5D4F4", "#185FA5", "#042C53"],
  ["#C0DD97", "#3B6D11", "#173404"],
  ["#F3B0C3", "#AB4766", "#521A2A"],
  ["#FFE5B4", "#B8860B", "#5C4033"]
];

// Feeded Standard Library Desk Parts presets (2ft width cabins, 1.5ft depth)
export const DEFAULT_DESK_PARTS = [
  { id: 'sides', n: "Sides", desc: "Divider Partition", w: 1.5, h: 4, f: 1, s: 1, role: 'side' },
  { id: 'back', n: "Back", desc: "Back Support Panel", w: 2, h: 2, f: 0, s: 1, role: 'back', sharedBack: true },
  { id: 'center', n: "Center", desc: "Desk Tabletop", w: 2, h: 1.5, f: 0, s: 1, role: 'seat' },
  { id: 'top', n: "top", desc: "Upper Book Shelf", w: 2, h: 0.5, f: 0, s: 1, role: 'seat' },
  { id: 'bottom', n: "Bottom", desc: "Lower Footrest Plank", w: 2, h: 0.5, f: 0, s: 1, role: 'seat' }
];

export const COMPACT_POD_PARTS = [
  { id: 'sides', n: "Sides", desc: "Divider Partition", w: 1.25, h: 3.5, f: 1, s: 1, role: 'side' },
  { id: 'back', n: "Back", desc: "Back Support Panel", w: 2, h: 2, f: 0, s: 1, role: 'back', sharedBack: true },
  { id: 'center', n: "Center", desc: "Desk Tabletop", w: 2, h: 1.25, f: 0, s: 1, role: 'seat' },
  { id: 'top', n: "top", desc: "Upper Book Shelf", w: 2, h: 0.5, f: 0, s: 1, role: 'seat' }
];

function ovl(a, b) {
  return a.x < b.x + b.w - 1e-6 && b.x < a.x + a.w - 1e-6 && a.y < b.y + b.h - 1e-6 && b.y < a.y + a.h - 1e-6;
}

// Quantity formula supporting both single-sided and both-sided (shared single back support)
function calcPartQty(p, S, deskType = 'single', seatsPerSide = 1) {
  if (deskType !== 'double') {
    return Math.max(0, Math.round((Number(p.f) || 0) + (Number(p.s) || 0) * S));
  }

  // Both-Sided Desk (Double-Sided / Back-to-Back sharing single back support)
  const isBack = p.role === 'back' || p.sharedBack || (p.n && p.n.toLowerCase().includes('back'));
  const isSide = p.role === 'side' || (p.n && p.n.toLowerCase().includes('side'));
  const sideSeats = Math.max(1, Math.round(Number(seatsPerSide) || Math.ceil(S / 2) || 1));

  if (isBack) {
    // Both sides share a single central back support:
    // 1 back panel is shared between 2 opposite desks!
    // For 3 seats on each side (total 6 seats), only 3 back panels are required!
    return Math.max(0, Math.round((Number(p.f) || 0) + (Number(p.s) || 0) * sideSeats));
  } else if (isSide) {
    // Divider partitions on both front and back rows:
    // Front row has (f + s * sideSeats) partitions
    // Back row has (f + s * sideSeats) partitions
    return Math.max(0, Math.round(((Number(p.f) || 0) + (Number(p.s) || 0) * sideSeats) * 2));
  } else {
    // Individual student seat surfaces (desk tabletop, top shelf, bottom footrest)
    // Every student seat (2 * sideSeats) gets its own piece!
    return Math.max(0, Math.round((Number(p.f) || 0) * 2 + (Number(p.s) || 0) * (2 * sideSeats)));
  }
}

function fit(sh, w, h, rot) {
  let best = null;
  sh.free.forEach((f) => {
    const orientations = rot ? [[w, h], [h, w]] : [[w, h]];
    orientations.forEach((o) => {
      if (o[0] <= f.w + 1e-9 && o[1] <= f.h + 1e-9) {
        const s = Math.min(f.w - o[0], f.h - o[1]);
        if (!best || s < best.s) best = { s: s, x: f.x, y: f.y, w: o[0], h: o[1] };
      }
    });
  });
  return best;
}

function commit(sh, b) {
  const nf = [];
  sh.free.forEach((f) => {
    if (!ovl(f, b)) { nf.push(f); return; }
    if (b.x > f.x) nf.push({ x: f.x, y: f.y, w: b.x - f.x, h: f.h });
    if (b.x + b.w < f.x + f.w) nf.push({ x: b.x + b.w, y: f.y, w: f.x + f.w - b.x - b.w, h: f.h });
    if (b.y > f.y) nf.push({ x: f.x, y: f.y, w: f.w, h: b.y - f.y });
    if (b.y + b.h < f.y + f.h) nf.push({ x: f.x, y: b.y + b.h, w: f.w, h: f.y + f.h - b.y - b.h });
  });
  sh.free = nf.filter((a, i) =>
    !nf.some((bItem, j) =>
      i !== j && bItem.x <= a.x + 1e-9 && bItem.y <= a.y + 1e-9 &&
      bItem.x + bItem.w >= a.x + a.w - 1e-9 && bItem.y + bItem.h >= a.y + a.h - 1e-9 &&
      (i > j || a.w !== bItem.w || a.h !== bItem.h || a.x !== bItem.x || a.y !== bItem.y)
    )
  );
}

function once(order, W, H, rot) {
  const sheets = [];
  let skip = 0;
  order.forEach((it) => {
    let b = null;
    let sh = null;
    for (let i = 0; i < sheets.length && !b; i++) {
      b = fit(sheets[i], it.w, it.h, rot);
      if (b) sh = sheets[i];
    }
    if (!b) {
      const ns = { free: [{ x: 0, y: 0, w: W, h: H }], items: [] };
      b = fit(ns, it.w, it.h, rot);
      if (!b) { skip++; return; }
      sheets.push(ns);
      sh = ns;
    }
    commit(sh, b);
    sh.items.push({ n: it.n, c: it.c, w: b.w, h: b.h, x: b.x, y: b.y });
  });
  return { sheets: sheets.map(s => s.items), skip: skip };
}

function area(sh) {
  return sh.reduce((s, p) => s + p.w * p.h, 0);
}

function bestPacking(items, W, H, rot) {
  if (items.length === 0) return { sheets: [], skip: 0, low: 0 };
  const tr = Math.max(8, Math.min(300, Math.floor(4000 / Math.max(1, items.length))));
  let b = null;
  for (let t = 0; t < tr; t++) {
    const o = items.slice();
    if (t === 0) o.sort((a, c) => c.w * c.h - a.w * a.h);
    else if (t === 1) o.sort((a, c) => Math.max(c.w, c.h) - Math.max(a.w, a.h) || c.w * c.h - a.w * a.h);
    else {
      for (let i = o.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const x = o[i]; o[i] = o[j]; o[j] = x;
      }
    }
    const r = once(o, W, H, rot);
    r.low = Math.min(...r.sheets.map(area).concat([1e9]));
    if (!b || r.skip < b.skip || (r.skip === b.skip && (r.sheets.length < b.sheets.length || (r.sheets.length === b.sheets.length && r.low < b.low)))) {
      b = r;
    }
  }
  return b;
}

function cutsSummary(sh) {
  const o = {};
  const a = [];
  sh.forEach((p) => {
    const k = `${p.n} (${p.w}′×${p.h}′)`;
    o[k] = (o[k] || 0) + 1;
  });
  for (let k in o) a.push(`${o[k]} × ${k}`);
  return a.join(", ");
}

export const SeatSetCuttingModule = () => {
  // Quantity and Desk Type states
  const [calcMode, setCalcMode] = useState('single'); // 'single' | 'batch'
  const [deskType, setDeskType] = useState('double'); // default to 'double' (both side shared back) or 'single'
  const [seats, setSeats] = useState(3); // Single-sided seats per set
  const [seatsPerSide, setSeatsPerSide] = useState(3); // Both-sided seats per side (front/back) -> 3+3 = 6 seats!
  const [lockers, setLockers] = useState(0); // Lockers per set
  const [sets, setSets] = useState(1);
  const [showAssemblyGuide, setShowAssemblyGuide] = useState(false);
  const [autoSyncDimensions, setAutoSyncDimensions] = useState(true); // Linked dimensions on

  // Multi-Seater Batch Combination state
  const [batchSeaters, setBatchSeaters] = useState([
    { id: 1, seater: 3, deskType: 'double', sets: 2, lockersPerSet: 0 },
    { id: 2, seater: 4, deskType: 'single', sets: 4, lockersPerSet: 0 },
  ]);

  const [sw, setSw] = useState(8);
  const [sh, setSh] = useState(4);
  const [rot, setRot] = useState(true);

  // Parts state (base desk seat parts)
  const [parts, setParts] = useState(DEFAULT_DESK_PARTS);

  // Dynamic Rate Master State (Cloud backed)
  const [masterRates, setMasterRates] = useState(getCachedRateMaster());
  const [showRateMaster, setShowRateMaster] = useState(false);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);

  // Material selection state (baggas vs mdf vs custom)
  const [boardType, setBoardType] = useState('baggas');
  const [mr, setMr] = useState(masterRates.baggas || 33);

  // Commercial Cost parameters
  const [mb, setMb] = useState('sheets');
  const [it, setIt] = useState(masterRates.transport || 0);
  const [em, setEm] = useState(masterRates.extraSeat ?? 200);
  const [emLocker, setEmLocker] = useState(masterRates.extraLocker ?? 200);
  const [lab, setLab] = useState(masterRates.labourSeat ?? 200);
  const [labLocker, setLabLocker] = useState(masterRates.labourLocker ?? 200);
  const [fx, setFx] = useState(masterRates.fixedCost || 0);
  // Margin states loaded dynamically from Cloud Database
  const [marginType, setMarginType] = useState(masterRates.marginType || 'percent'); // 'percent' | 'rate'
  const [mg, setMg] = useState(masterRates.margin ?? 20); // Margin %
  const [mgRate, setMgRate] = useState(masterRates.marginRate ?? 500); // Margin ₹ / seat
  const [gst, setGst] = useState(masterRates.gst || 0);
  const [adv, setAdv] = useState(masterRates.advance ?? 50);
  const [rec, setRec] = useState(0);

  // Sync with Cloud Rate Master on Mount & Event Broadcast
  useEffect(() => {
    let isMounted = true;
    fetchMasterRates().then((data) => {
      if (isMounted && data) {
        setMasterRates(data);
        if (boardType === 'baggas') setMr(data.baggas);
        else if (boardType === 'mdf') setMr(data.mdf);
        setEm(data.extraSeat);
        setEmLocker(data.extraLocker);
        setLab(data.labourSeat);
        setLabLocker(data.labourLocker);
        if (data.marginType) setMarginType(data.marginType);
        if (data.margin !== undefined) setMg(data.margin);
        if (data.marginRate !== undefined) setMgRate(data.marginRate);
        setGst(data.gst);
        setAdv(data.advance);
        setIt(data.transport);
      }
    });

    const handleMasterUpdate = (e) => {
      if (isMounted && e.detail) {
        const data = e.detail;
        setMasterRates(data);
        if (boardType === 'baggas') setMr(data.baggas);
        else if (boardType === 'mdf') setMr(data.mdf);
        setEm(data.extraSeat);
        setEmLocker(data.extraLocker);
        setLab(data.labourSeat);
        setLabLocker(data.labourLocker);
        if (data.marginType) setMarginType(data.marginType);
        if (data.margin !== undefined) setMg(data.margin);
        if (data.marginRate !== undefined) setMgRate(data.marginRate);
        setGst(data.gst);
        setAdv(data.advance);
        setIt(data.transport);
      }
    };

    window.addEventListener('aaditya:rate-master-updated', handleMasterUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener('aaditya:rate-master-updated', handleMasterUpdate);
    };
  }, []);

  const cardStyle = { backgroundColor: 'white', padding: '1.25rem', borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.03)', marginBottom: '1.25rem', border: '1px solid #e2e8f0' };
  const inputStyle = { width: '100%', padding: '0.55rem 0.7rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.875rem', backgroundColor: '#f8fafc', color: '#0f172a' };
  const labelStyle = { display: 'block', fontSize: '0.775rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' };

  // Handle Material Board Selector using master rates
  const handleBoardSelect = (type) => {
    setBoardType(type);
    if (type === 'baggas') setMr(masterRates.baggas);
    else if (type === 'mdf') setMr(masterRates.mdf);
  };

  // Helper to add/remove batch rows
  const handleAddBatchRow = () => {
    const nextId = Date.now();
    setBatchSeaters(prev => [...prev, { id: nextId, seater: 3, deskType: 'double', sets: 1, lockersPerSet: 0 }]);
  };

  const handleRemoveBatchRow = (id) => {
    if (batchSeaters.length <= 1) return;
    setBatchSeaters(prev => prev.filter(b => b.id !== id));
  };

  const handleUpdateBatchRow = (id, field, val) => {
    setBatchSeaters(prev => prev.map(b => b.id === id ? { ...b, [field]: field === 'deskType' ? val : Math.max(0, Number(val) || 0) } : b));
  };

  // Build items array combining Desk Seat parts + Locker parts separately
  const buildItems = (S, L, N, dType, sideS) => {
    const items = [];
    // 1. Desk Seat parts
    parts.forEach((p, i) => {
      const q = calcPartQty(p, S, dType, sideS) * N;
      const isBack = p.role === 'back' || p.sharedBack || (p.n && p.n.toLowerCase().includes('back'));
      const label = dType === 'double' && isBack ? `${p.n} (Shared Back)` : p.n;
      for (let k = 0; k < q; k++) {
        items.push({ n: label, w: Number(p.w) || 0, h: Number(p.h) || 0, c: i });
      }
    });
    // 2. Separate Locker parts
    if (L > 0) {
      const lockerIndex1 = parts.length;
      const lockerIndex2 = parts.length + 1;
      const qL1 = 4 * L * N;
      for (let k = 0; k < qL1; k++) {
        items.push({ n: "L1 (Locker 2′×1′)", w: 2, h: 1, c: lockerIndex1 });
      }
      const qL2 = 2 * L * N;
      for (let k = 0; k < qL2; k++) {
        items.push({ n: "L2 (Locker 1′×1′)", w: 1, h: 1, c: lockerIndex2 });
      }
    }
    return items;
  };

  // Perform packing & cost calculation
  const calcResults = useMemo(() => {
    const N = Math.max(1, Math.floor(Number(sets) || 1));
    const L = Math.max(0, Math.floor(Number(lockers) || 0));
    const W = Math.max(0.1, Number(sw) || 8);
    const H = Math.max(0.1, Number(sh) || 4);
    const sheetArea = W * H;

    let allItems = [];
    let seatsAll = 0;
    let lockersAll = 0;
    let totalSeatsPerSet = 0;
    let effectiveSeatsPerSide = 1;

    if (calcMode === 'single') {
      if (deskType === 'double') {
        // Both-Side Desk: 3 seats set means 3 on each side = 6 Total Seats!
        // 4 seats set = 8 Total Seats! 5 = 10, 6 = 12!
        effectiveSeatsPerSide = Math.max(1, Math.floor(Number(seatsPerSide) || 1));
        totalSeatsPerSet = effectiveSeatsPerSide * 2;
      } else {
        // Single-Sided Desk
        totalSeatsPerSet = Math.max(1, Math.floor(Number(seats) || 1));
        effectiveSeatsPerSide = totalSeatsPerSet;
      }

      seatsAll = totalSeatsPerSet * N;
      lockersAll = L * N;
      allItems = buildItems(totalSeatsPerSet, L, N, deskType, effectiveSeatsPerSide);
    } else {
      // Multi-seater batch mode (combination of e.g. 2x 3-seater both-side + 4x 4-seater single)
      batchSeaters.forEach((bRow) => {
        const bDeskType = bRow.deskType || 'single';
        const bSeater = Math.max(1, Math.floor(Number(bRow.seater) || 1));
        const bN = Math.max(1, Math.floor(Number(bRow.sets) || 1));
        const bL = Math.max(0, Math.floor(Number(bRow.lockersPerSet) || 0));

        // When deskType is 'double', bSeater means seats per side!
        // So 3-seater both side = 6 seats, 4 = 8 seats, 5 = 10 seats, 6 = 12 seats!
        const rowSeatsPerSet = bDeskType === 'double' ? bSeater * 2 : bSeater;
        const rowSideSeats = bDeskType === 'double' ? bSeater : Math.max(1, Math.ceil(bSeater / 2));

        seatsAll += rowSeatsPerSet * bN;
        lockersAll += bL * bN;

        // Desk Seat parts
        parts.forEach((p, i) => {
          const q = calcPartQty(p, rowSeatsPerSet, bDeskType, rowSideSeats) * bN;
          const isBack = p.role === 'back' || p.sharedBack || (p.n && p.n.toLowerCase().includes('back'));
          const tag = bDeskType === 'double' && isBack ? `${bSeater}S(2S)-${p.n} (Shared)` : `${bSeater}S-${p.n}`;
          for (let k = 0; k < q; k++) {
            allItems.push({ n: tag, w: Number(p.w) || 0, h: Number(p.h) || 0, c: i });
          }
        });

        // Separate Locker parts
        if (bL > 0) {
          const lockerIndex1 = parts.length;
          const lockerIndex2 = parts.length + 1;
          const qL1 = 4 * bL * bN;
          for (let k = 0; k < qL1; k++) {
            allItems.push({ n: `${bSeater}S-L1 (2′×1′)`, w: 2, h: 1, c: lockerIndex1 });
          }
          const qL2 = 2 * bL * bN;
          for (let k = 0; k < qL2; k++) {
            allItems.push({ n: `${bSeater}S-L2 (1′×1′)`, w: 1, h: 1, c: lockerIndex2 });
          }
        }
      });
    }

    const pack = bestPacking(allItems, W, H, rot);
    let list = pack.sheets;
    let counts = list.map(() => 1);
    let skip = pack.skip;

    const nS = counts.reduce((a, b) => a + b, 0);
    let usedSqFt = 0;
    list.forEach((sheet, idx) => {
      usedSqFt += area(sheet) * counts[idx];
    });

    const totalPieces = allItems.length;
    const totalSheetSqFt = nS * sheetArea;
    const leftoverSqFt = Math.max(0, totalSheetSqFt - usedSqFt);
    const usagePercent = totalSheetSqFt > 0 ? (usedSqFt / totalSheetSqFt) * 100 : 0;
    const sqFtPerSeat = seatsAll > 0 ? usedSqFt / seatsAll : 0;

    // Financial calculations
    const materialRate = Number(mr) || 0;
    const matSqFt = mb === 'used' ? usedSqFt : totalSheetSqFt;
    const matCost = matSqFt * materialRate;
    const importCost = nS * (Number(it) || 0);

    // Extra material cost: seats + lockers (using exact total seats!)
    const extraMatCostSeat = seatsAll * (Number(em) || 0);
    const extraMatCostLocker = lockersAll * (Number(emLocker) || 0);
    const extraMatCost = extraMatCostSeat + extraMatCostLocker;

    // Labour cost: seats + lockers (using exact total seats!)
    const labourCostSeat = seatsAll * (Number(lab) || 0);
    const labourCostLocker = lockersAll * (Number(labLocker) || 0);
    const labourCost = labourCostSeat + labourCostLocker;

    const fixedCost = Number(fx) || 0;

    const baseTotalCost = matCost + importCost + extraMatCost + labourCost + fixedCost;

    // Margin Calculation supporting both % Percentage and ₹ Rate per seat (loaded from DB)
    let marginAmount = 0;
    let marginPerc = 0;
    let marginPerSeat = 0;

    if (marginType === 'rate') {
      const ratePerSeatVal = Number(mgRate) || 0;
      marginAmount = ratePerSeatVal * seatsAll;
      marginPerSeat = ratePerSeatVal;
      marginPerc = baseTotalCost > 0 ? (marginAmount / baseTotalCost) * 100 : 0;
    } else {
      marginPerc = Number(mg) || 0;
      marginAmount = baseTotalCost * (marginPerc / 100);
      marginPerSeat = seatsAll > 0 ? marginAmount / seatsAll : 0;
    }

    const subtotal = baseTotalCost + marginAmount;

    const gstPerc = Number(gst) || 0;
    const gstAmount = subtotal * (gstPerc / 100);
    const totalSellingPrice = subtotal + gstAmount;

    const advPerc = Math.min(100, Math.max(0, Number(adv) || 0));
    const advanceAsked = totalSellingPrice * (advPerc / 100);
    const advanceRec = Number(rec) || 0;
    const advanceDue = Math.max(0, advanceAsked - advanceRec);
    const balanceRemaining = totalSellingPrice - Math.max(advanceAsked, advanceRec);

    const pricePerSeat = seatsAll > 0 ? totalSellingPrice / seatsAll : 0;
    const baseCostPerSeat = seatsAll > 0 ? baseTotalCost / seatsAll : 0;

    // Calculate material & panel savings from Both-Side Shared Back support
    let savedBackPcs = 0;
    let savedBackSqFt = 0;
    const backPart = parts.find(p => p.role === 'back' || p.sharedBack || (p.n && p.n.toLowerCase().includes('back')));
    if (backPart) {
      const bArea = (Number(backPart.w) || 0) * (Number(backPart.h) || 0);
      if (calcMode === 'single' && deskType === 'double') {
        const singleBacks = Math.max(0, Math.round((Number(backPart.f) || 0) + (Number(backPart.s) || 0) * (effectiveSeatsPerSide * 2))) * N;
        const doubleBacks = Math.max(0, Math.round((Number(backPart.f) || 0) + (Number(backPart.s) || 0) * effectiveSeatsPerSide)) * N;
        savedBackPcs = Math.max(0, singleBacks - doubleBacks);
        savedBackSqFt = savedBackPcs * bArea;
      }
    }

    return {
      S: totalSeatsPerSet,
      seatsPerSide: effectiveSeatsPerSide,
      L, N, W, H, sheetArea,
      deskType,
      marginType,
      marginRateVal: Number(mgRate) || 0,
      list, counts, skip, nS,
      totalPieces, usedSqFt, totalSheetSqFt, leftoverSqFt, usagePercent, sqFtPerSeat,
      seatsAll, lockersAll, materialRate, matSqFt, matCost, importCost,
      extraMatCostSeat, extraMatCostLocker, extraMatCost,
      labourCostSeat, labourCostLocker, labourCost, fixedCost,
      baseTotalCost, marginPerc, marginAmount, marginPerSeat, pricePerSeat, baseCostPerSeat,
      subtotal, gstPerc, gstAmount, totalSellingPrice,
      advPerc, advanceAsked, advanceRec, advanceDue, balanceRemaining,
      calcMode,
      savedBackPcs, savedBackSqFt,
      batchSeaters: calcMode === 'batch' ? batchSeaters.map(b => {
        const isD = b.deskType === 'double';
        const sPerSide = Number(b.seater) || 1;
        const rowSeats = isD ? sPerSide * 2 * (Number(b.sets) || 1) : sPerSide * (Number(b.sets) || 1);
        return {
          id: b.id,
          seater: sPerSide,
          deskType: b.deskType || 'single',
          sets: Number(b.sets) || 1,
          seats: rowSeats,
          lockersPerSet: Number(b.lockersPerSet) || 0
        };
      }) : null
    };
  }, [calcMode, deskType, batchSeaters, seats, seatsPerSide, lockers, sets, sw, sh, rot, parts, mr, mb, it, em, emLocker, lab, labLocker, fx, mg, mgRate, marginType, gst, adv, rec]);

  // SMART DIMENSION LINKING HANDLER:
  // 1. Center Width <--> Back Width <--> Top Shelf Width <--> Bottom Shelf Width
  // 2. Center Length/Depth (h) <--> Sides Length/Depth (w)
  const handlePartChange = (idx, key, val) => {
    const numVal = Math.max(0, parseFloat(val) || 0);
    const updated = parts.map((p, i) => i === idx ? { ...p } : { ...p });

    if (key === 'n') {
      updated[idx].n = val || '?';
    } else if (key === 'desc') {
      updated[idx].desc = val;
    } else if (key === 'role') {
      updated[idx].role = val;
      if (val === 'back') updated[idx].sharedBack = true;
      else if (val === 'side') updated[idx].sharedBack = false;
    } else if (key === 'sharedBack') {
      updated[idx].sharedBack = Boolean(val);
    } else {
      updated[idx][key] = numVal;

      if (autoSyncDimensions) {
        const targetPart = updated[idx];
        const targetName = (targetPart.n || '').toLowerCase();
        const targetRole = targetPart.role || '';

        // 1. WIDTH SYNC: Center width <--> Back width <--> Top width <--> Bottom width
        const isWidthKey = (key === 'w' && (
          targetName.includes('center') || 
          targetName.includes('back') || 
          targetName.includes('top') || 
          targetName.includes('bottom') || 
          targetRole === 'back'
        ));

        if (isWidthKey) {
          updated.forEach(p => {
            const pName = (p.n || '').toLowerCase();
            const pRole = p.role || '';
            if (pName.includes('center') || pName.includes('back') || pName.includes('top') || pName.includes('bottom') || pRole === 'back') {
              p.w = numVal;
            }
          });
        }

        // 2. LENGTH/DEPTH SYNC: Center depth (h) <--> Sides depth (w)
        if (targetName.includes('center') && key === 'h') {
          // Center's depth changed -> sync to Sides' length (w)
          updated.forEach(p => {
            const pName = (p.n || '').toLowerCase();
            if (pName.includes('side') || p.role === 'side') {
              p.w = numVal;
            }
          });
        } else if ((targetName.includes('side') || targetRole === 'side') && key === 'w') {
          // Sides' length changed -> sync to Center's depth (h)
          updated.forEach(p => {
            const pName = (p.n || '').toLowerCase();
            if (pName.includes('center')) {
              p.h = numVal;
            }
          });
        }
      }
    }
    setParts(updated);
  };

  // Master Cabin Width Quick Controller (updates Center, Back, Top, Bottom)
  const handleMasterWidthChange = (newW) => {
    const val = Math.max(0.1, parseFloat(newW) || 0);
    setParts(prev => prev.map(p => {
      const pName = (p.n || '').toLowerCase();
      const pRole = p.role || '';
      if (pName.includes('center') || pName.includes('back') || pName.includes('top') || pName.includes('bottom') || pRole === 'back') {
        return { ...p, w: val };
      }
      return p;
    }));
  };

  // Master Cabin Depth Quick Controller (updates Center h, Sides w)
  const handleMasterDepthChange = (newD) => {
    const val = Math.max(0.1, parseFloat(newD) || 0);
    setParts(prev => prev.map(p => {
      const pName = (p.n || '').toLowerCase();
      const pRole = p.role || '';
      if (pName.includes('center')) {
        return { ...p, h: val };
      }
      if (pName.includes('side') || pRole === 'side') {
        return { ...p, w: val };
      }
      return p;
    }));
  };

  const handleAddPart = () => {
    const nextChar = String.fromCharCode(65 + parts.length);
    setParts([...parts, { 
      id: `custom_${Date.now()}`, 
      n: `Part ${nextChar}`, 
      desc: "Custom Component", 
      w: 2, 
      h: 1.5, 
      f: 0, 
      s: 1, 
      role: 'seat', 
      sharedBack: false 
    }]);
  };

  const handleDeletePart = (idx) => {
    if (parts.length <= 1) return;
    setParts(parts.filter((_, i) => i !== idx));
  };

  const handleApplyPreset = (presetType) => {
    if (presetType === 'single_std') {
      setParts(DEFAULT_DESK_PARTS);
      setDeskType('single');
      setSeats(3);
    } else if (presetType === 'double_std') {
      setParts(DEFAULT_DESK_PARTS);
      setDeskType('double');
      setSeatsPerSide(3);
    } else if (presetType === 'compact_pod') {
      setParts(COMPACT_POD_PARTS);
      setDeskType('double');
      setSeatsPerSide(3);
    }
  };

  const handleResetDefaults = () => {
    setDeskType('double');
    setSeats(3);
    setSeatsPerSide(3);
    setLockers(0);
    setSets(1);
    setSw(8);
    setSh(4);
    setRot(true);
    setParts(DEFAULT_DESK_PARTS);
    setAutoSyncDimensions(true);
    setBoardType('baggas');
    setMr(masterRates.baggas || 33);
    setMb('sheets');
    setIt(masterRates.transport || 0);
    setEm(masterRates.extraSeat ?? 200);
    setEmLocker(masterRates.extraLocker ?? 200);
    setLab(masterRates.labourSeat ?? 200);
    setLabLocker(masterRates.labourLocker ?? 200);
    setFx(masterRates.fixedCost || 0);
    setMarginType(masterRates.marginType || 'percent');
    setMg(masterRates.margin ?? 20);
    setMgRate(masterRates.marginRate ?? 500);
    setGst(masterRates.gst || 0);
    setAdv(masterRates.advance ?? 50);
    setRec(0);
  };

  const mFmt = (val) => `₹ ${Math.round(val).toLocaleString('en-IN')}`;

  // Current values for Master Sync display
  const centerPart = parts.find(p => (p.n || '').toLowerCase().includes('center')) || parts[2] || parts[0];
  const sidePart = parts.find(p => (p.n || '').toLowerCase().includes('side')) || parts[0];
  const backPart = parts.find(p => (p.n || '').toLowerCase().includes('back')) || parts[1];

  const currentCabinWidth = centerPart ? centerPart.w : 2;
  const currentCabinDepth = centerPart ? centerPart.h : 1.5;
  const currentPartitionHeight = sidePart ? sidePart.h : 4;
  const currentBackHeight = backPart ? backPart.h : 2;

  // Total pieces for 1 set in current single mode
  const totalPiecesInCurrentSet = useMemo(() => {
    const currentSideS = deskType === 'double' ? seatsPerSide : Math.ceil(seats / 2);
    const currentTotalS = deskType === 'double' ? seatsPerSide * 2 : seats;
    return parts.reduce((sum, p) => sum + calcPartQty(p, currentTotalS, deskType, currentSideS), 0);
  }, [parts, deskType, seats, seatsPerSide]);

  return (
    <div style={{ maxWidth: '1120px', margin: '0 auto', padding: '0 0.5rem' }}>
      {/* Module Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', color: '#1e293b', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 800 }}>
            <Scissors size={24} color="#0f6e56" /> Seat Set Cutting & Advance Calculator
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.825rem', margin: '0.2rem 0 0 0' }}>
            2D Sheet cutting optimization, Auto-Synchronized Dimensions & Both-Side Shared Back Support.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setShowRateMaster(true)}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.85rem', backgroundColor: '#e1f5ee', border: '1px solid #0f6e56', borderRadius: '8px', color: '#04342c', fontSize: '0.825rem', fontWeight: 700, cursor: 'pointer' }}
            title="Configure centralized company rate master"
          >
            <Settings size={15} color="#0f6e56" /> Rate Master
          </button>
          <button
            type="button"
            onClick={handleResetDefaults}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.85rem', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', color: '#475569', fontSize: '0.825rem', fontWeight: 600, cursor: 'pointer' }}
          >
            <RotateCcw size={15} /> Reset
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
        {/* Left Column: Dimensions, Desk Setup & Parts */}
        <div>
          {/* Card 1: Sheet & Quantity Config with Desk Type Option */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h3 style={{ fontSize: '0.95rem', color: '#0f172a', margin: 0, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Layers size={18} color="#0f6e56" /> Sheet & Desk Configuration
              </h3>

              {/* Mode Toggle Buttons */}
              <div style={{ display: 'flex', gap: '0.25rem', background: '#f1f5f9', padding: '3px', borderRadius: '8px' }}>
                <button
                  type="button"
                  onClick={() => setCalcMode('single')}
                  style={{
                    padding: '0.3rem 0.65rem',
                    borderRadius: '6px',
                    border: 'none',
                    background: calcMode === 'single' ? 'white' : 'none',
                    color: calcMode === 'single' ? '#0f6e56' : '#64748b',
                    fontWeight: 700,
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    boxShadow: calcMode === 'single' ? '0 1px 4px rgba(0,0,0,0.1)' : 'none'
                  }}
                >
                  Single Set
                </button>
                <button
                  type="button"
                  onClick={() => setCalcMode('batch')}
                  style={{
                    padding: '0.3rem 0.65rem',
                    borderRadius: '6px',
                    border: 'none',
                    background: calcMode === 'batch' ? 'white' : 'none',
                    color: calcMode === 'batch' ? '#0f6e56' : '#64748b',
                    fontWeight: 700,
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    boxShadow: calcMode === 'batch' ? '0 1px 4px rgba(0,0,0,0.1)' : 'none'
                  }}
                >
                  🪑 Batch Order
                </button>
              </div>
            </div>

            {/* Desk Arrangement Selector: Single Sided vs Both-Sided Desk */}
            {calcMode === 'single' && (
              <div style={{ marginBottom: '1.15rem' }}>
                <label style={labelStyle}>Desk Arrangement & Layout</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setDeskType('single');
                      if (seatsPerSide) setSeats(seatsPerSide);
                    }}
                    style={{
                      padding: '0.65rem 0.75rem',
                      borderRadius: '8px',
                      border: deskType === 'single' ? '2px solid #0f6e56' : '1px solid #cbd5e1',
                      backgroundColor: deskType === 'single' ? '#e1f5ee' : '#f8fafc',
                      color: deskType === 'single' ? '#04342c' : '#475569',
                      fontWeight: 700,
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem' }}>
                      <span>➡️ Single-Sided</span>
                    </div>
                    <span style={{ fontSize: '0.7rem', color: deskType === 'single' ? '#0f6e56' : '#64748b', fontWeight: 500, display: 'block', marginTop: '2px' }}>
                      1-way row (1 back per seat)
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDeskType('double');
                      if (seats) setSeatsPerSide(seats);
                    }}
                    style={{
                      padding: '0.65rem 0.75rem',
                      borderRadius: '8px',
                      border: deskType === 'double' ? '2px solid #0f6e56' : '1px solid #cbd5e1',
                      backgroundColor: deskType === 'double' ? '#e1f5ee' : '#f8fafc',
                      color: deskType === 'double' ? '#04342c' : '#475569',
                      fontWeight: 700,
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '0.85rem' }}>🔄 Both-Sided</span>
                      <span style={{ fontSize: '0.65rem', background: '#dcfce7', color: '#15803d', padding: '1px 5px', borderRadius: '4px', fontWeight: 800 }}>SHARED BACK</span>
                    </div>
                    <span style={{ fontSize: '0.7rem', color: deskType === 'double' ? '#0f6e56' : '#64748b', fontWeight: 500, display: 'block', marginTop: '2px' }}>
                      Back-to-back (1 shared back)
                    </span>
                  </button>
                </div>
              </div>
            )}

            {calcMode === 'single' ? (
              <div>
                {deskType === 'double' ? (
                  /* Both-Sided Desk Configuration Details */
                  <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '0.85rem', marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#166534', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Users size={16} /> Both-Sided Configuration (Front + Back)
                      </span>
                      <span style={{ fontSize: '0.78rem', background: '#166534', color: 'white', padding: '2px 8px', borderRadius: '12px', fontWeight: 800 }}>
                        Total: {seatsPerSide * 2} Seats in Set
                      </span>
                    </div>

                    {/* Quick Seater Pills for Both-Sided (Clearly showing 3 -> 6, 4 -> 8, 5 -> 10, 6 -> 12) */}
                    <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                      {[
                        { label: '3-Seat Set (3+3 = 6 Seats)', val: 3 },
                        { label: '4-Seat Set (4+4 = 8 Seats)', val: 4 },
                        { label: '5-Seat Set (5+5 = 10 Seats)', val: 5 },
                        { label: '6-Seat Set (6+6 = 12 Seats)', val: 6 },
                        { label: '2-Seat Set (2+2 = 4 Seats)', val: 2 },
                      ].map(pill => (
                        <button
                          key={pill.val}
                          type="button"
                          onClick={() => setSeatsPerSide(pill.val)}
                          style={{
                            padding: '0.3rem 0.55rem',
                            borderRadius: '6px',
                            border: seatsPerSide === pill.val ? '2px solid #166534' : '1px solid #86efac',
                            backgroundColor: seatsPerSide === pill.val ? '#166534' : 'white',
                            color: seatsPerSide === pill.val ? 'white' : '#166534',
                            fontSize: '0.725rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          {pill.label}
                        </button>
                      ))}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <label style={labelStyle}>Seats Per Side (Front/Back)</label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <input
                            type="number"
                            min="1"
                            step="1"
                            style={{ ...inputStyle, fontWeight: 800, fontSize: '1rem', borderColor: '#86efac', color: '#166534' }}
                            value={seatsPerSide}
                            onChange={e => setSeatsPerSide(Math.max(1, parseInt(e.target.value) || 1))}
                          />
                        </div>
                        <span style={{ fontSize: '0.7rem', color: '#166534', marginTop: '3px', display: 'block', fontWeight: 600 }}>
                          {seatsPerSide} Front + {seatsPerSide} Back = <strong>{seatsPerSide * 2} Seats</strong>
                        </span>
                      </div>
                      <div>
                        <label style={labelStyle}>Number of Sets</label>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          style={inputStyle}
                          value={sets}
                          onChange={e => setSets(Math.max(1, parseInt(e.target.value) || 1))}
                        />
                        <span style={{ fontSize: '0.7rem', color: '#0f6e56', marginTop: '3px', display: 'block', fontWeight: 700 }}>
                          Total order: {seatsPerSide * 2 * sets} seats
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
                      <div>
                        <label style={labelStyle}>Lockers Per Set</label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          style={{ ...inputStyle, backgroundColor: lockers > 0 ? '#f0fdf4' : '#f8fafc', borderColor: lockers > 0 ? '#86efac' : '#cbd5e1', fontWeight: lockers > 0 ? 700 : 400 }}
                          value={lockers}
                          onChange={e => setLockers(e.target.value)}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Sheet Dimensions (L × W)</label>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <input type="number" min="0.5" step="0.25" style={inputStyle} value={sw} onChange={e => setSw(e.target.value)} placeholder="Length" />
                          <input type="number" min="0.5" step="0.25" style={inputStyle} value={sh} onChange={e => setSh(e.target.value)} placeholder="Width" />
                        </div>
                      </div>
                    </div>

                    <div style={{ marginTop: '0.65rem', padding: '0.5rem 0.65rem', backgroundColor: '#e1f5ee', borderRadius: '6px', fontSize: '0.75rem', color: '#04342c', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Shield size={16} color="#0f6e56" style={{ flexShrink: 0 }} />
                      <span>
                        <strong>Shared Back Benefit:</strong> Front & Back share 1 back panel. Only <strong>{seatsPerSide}</strong> back panels needed for {seatsPerSide * 2} seats (50% material saved)!
                      </span>
                    </div>
                  </div>
                ) : (
                  /* Standard Single-Sided Grid */
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={labelStyle}>Seats Per Set</label>
                      <input type="number" min="1" step="1" style={inputStyle} value={seats} onChange={e => setSeats(e.target.value)} />
                      <span style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '3px', display: 'block' }}>
                        Single Row: <strong>{seats} seats per set</strong>
                      </span>
                    </div>
                    <div>
                      <label style={labelStyle}>Lockers Per Set</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        style={{ ...inputStyle, backgroundColor: lockers > 0 ? '#f0fdf4' : '#f8fafc', borderColor: lockers > 0 ? '#86efac' : '#cbd5e1', fontWeight: lockers > 0 ? 700 : 400 }}
                        value={lockers}
                        onChange={e => setLockers(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Number of Sets</label>
                      <input type="number" min="1" step="1" style={inputStyle} value={sets} onChange={e => setSets(e.target.value)} />
                      <span style={{ fontSize: '0.7rem', color: '#0f6e56', marginTop: '3px', display: 'block', fontWeight: 700 }}>
                        Total order: {seats * sets} seats
                      </span>
                    </div>
                    <div>
                      <label style={labelStyle}>Sheet Dimensions (L × W)</label>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <input type="number" min="0.5" step="0.25" style={inputStyle} value={sw} onChange={e => setSw(e.target.value)} placeholder="Length" />
                        <input type="number" min="0.5" step="0.25" style={inputStyle} value={sh} onChange={e => setSh(e.target.value)} placeholder="Width" />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Multi-Seater Combination Mode UI with Both-Side support per row */
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#166534' }}>
                    Multi-Seater Combination Order (Single & Both-Sided)
                  </span>
                  <button
                    type="button"
                    onClick={handleAddBatchRow}
                    style={{ fontSize: '0.75rem', background: '#dcfce7', color: '#15803d', border: '1px solid #86efac', padding: '0.25rem 0.5rem', borderRadius: '4px', cursor: 'pointer', fontWeight: 700 }}
                  >
                    + Add Config
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                  {batchSeaters.map((bRow) => {
                    const isBothSide = bRow.deskType === 'double';
                    const seatsInThisSet = isBothSide ? bRow.seater * 2 : bRow.seater;

                    return (
                      <div key={bRow.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#f8fafc', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', flexWrap: 'wrap' }}>
                        <div style={{ flex: 1.4, minWidth: '130px' }}>
                          <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Seater Config:</span>
                          <select style={inputStyle} value={bRow.seater} onChange={e => handleUpdateBatchRow(bRow.id, 'seater', e.target.value)}>
                            <option value="1">1-Seat {isBothSide ? '(1+1 = 2 Seats)' : '(1 Seat)'}</option>
                            <option value="2">2-Seat {isBothSide ? '(2+2 = 4 Seats)' : '(2 Seats)'}</option>
                            <option value="3">3-Seat {isBothSide ? '(3+3 = 6 Seats)' : '(3 Seats)'}</option>
                            <option value="4">4-Seat {isBothSide ? '(4+4 = 8 Seats)' : '(4 Seats)'}</option>
                            <option value="5">5-Seat {isBothSide ? '(5+5 = 10 Seats)' : '(5 Seats)'}</option>
                            <option value="6">6-Seat {isBothSide ? '(6+6 = 12 Seats)' : '(6 Seats)'}</option>
                          </select>
                        </div>

                        <div style={{ flex: 1.4, minWidth: '130px' }}>
                          <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Layout:</span>
                          <select style={{ ...inputStyle, fontWeight: 600, color: isBothSide ? '#166534' : '#0f172a' }} value={bRow.deskType || 'single'} onChange={e => handleUpdateBatchRow(bRow.id, 'deskType', e.target.value)}>
                            <option value="single">➡️ Single-Sided</option>
                            <option value="double">🔄 Both-Side (Shared Back)</option>
                          </select>
                        </div>

                        <div style={{ flex: 0.8, minWidth: '70px' }}>
                          <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Sets:</span>
                          <input type="number" min={1} style={{ ...inputStyle, textAlign: 'center', fontWeight: 700 }} value={bRow.sets} onChange={e => handleUpdateBatchRow(bRow.id, 'sets', e.target.value)} />
                        </div>

                        <div style={{ flex: 0.8, minWidth: '70px' }}>
                          <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Lockers:</span>
                          <input type="number" min={0} style={{ ...inputStyle, textAlign: 'center' }} value={bRow.lockersPerSet} onChange={e => handleUpdateBatchRow(bRow.id, 'lockersPerSet', e.target.value)} />
                        </div>

                        <div style={{ minWidth: '80px', textAlign: 'right' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: isBothSide ? '#166534' : '#0f6e56' }}>
                            {seatsInThisSet * bRow.sets} Seats
                          </span>
                        </div>

                        {batchSeaters.length > 1 && (
                          <button type="button" onClick={() => handleRemoveBatchRow(bRow.id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '0.2rem' }} title="Remove">
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div>
                  <label style={labelStyle}>Sheet Dimensions (L × W)</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input type="number" min="0.5" step="0.25" style={inputStyle} value={sw} onChange={e => setSw(e.target.value)} placeholder="Length" />
                    <input type="number" min="0.5" step="0.25" style={inputStyle} value={sh} onChange={e => setSh(e.target.value)} placeholder="Width" />
                  </div>
                </div>
              </div>
            )}

            {/* Quick Locker Toggle Shortcut */}
            {calcMode === 'single' && (
              <div style={{ marginTop: '0.85rem', padding: '0.55rem 0.75rem', backgroundColor: lockers > 0 ? '#f0fdf4' : '#f8fafc', border: `1px solid ${lockers > 0 ? '#bbf7d0' : '#e2e8f0'}`, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Lock size={15} color={lockers > 0 ? '#166534' : '#64748b'} />
                  <span style={{ fontSize: '0.78rem', fontWeight: 600, color: lockers > 0 ? '#166534' : '#475569' }}>
                    Locker Option (2′×1′ 4pcs, 1′×1′ 2pcs)
                  </span>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700, color: '#0f6e56' }}>
                  <input
                    type="checkbox"
                    checked={lockers > 0}
                    onChange={e => setLockers(e.target.checked ? (deskType === 'double' ? seatsPerSide * 2 : seats) : 0)}
                    style={{ width: '16px', height: '16px', accentColor: '#0f6e56' }}
                  />
                  {lockers > 0 ? 'Enabled' : 'Add Locker'}
                </label>
              </div>
            )}

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.75rem', fontSize: '0.85rem', color: '#334155', cursor: 'pointer' }}>
              <input type="checkbox" checked={rot} onChange={e => setRot(e.target.checked)} style={{ width: '16px', height: '16px', accentColor: '#0f6e56' }} />
              Allow rotating pieces (90° turn)
            </label>
          </div>

          {/* Card 2: FEEDED DESK SEAT PARTS UI WITH AUTOMATIC SYNCHRONIZATION */}
          <div style={cardStyle}>
            {/* Header with Title and Presets */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <h3 style={{ fontSize: '0.95rem', color: '#0f172a', margin: 0, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Box size={18} color="#0f6e56" /> Feeded Desk Seat Parts & Dimensions
                </h3>
                <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                  Precision cut dimensions for partitions, shared back & tabletops
                </span>
              </div>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setAutoSyncDimensions(!autoSyncDimensions)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    padding: '0.3rem 0.65rem',
                    backgroundColor: autoSyncDimensions ? '#e1f5ee' : '#f1f5f9',
                    color: autoSyncDimensions ? '#04342c' : '#64748b',
                    border: `1px solid ${autoSyncDimensions ? '#0f6e56' : '#cbd5e1'}`,
                    borderRadius: '6px',
                    fontSize: '0.725rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                  title="When ON: Center Width syncs with Back, Top & Bottom; Center Depth syncs with Sides"
                >
                  {autoSyncDimensions ? <Link size={13} color="#0f6e56" /> : <Unlink size={13} />}
                  {autoSyncDimensions ? '🔗 Dimensions Linked' : 'Unlinked'}
                </button>
                <button
                  type="button"
                  onClick={handleAddPart}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.3rem 0.65rem', backgroundColor: '#0f6e56', color: 'white', border: 'none', borderRadius: '6px', fontSize: '0.725rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  <Plus size={14} /> Add Piece
                </button>
              </div>
            </div>

            {/* MASTER CABIN DIMENSIONS BAR (Direct 1-Click Sync Control) */}
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '0.65rem 0.75rem', marginBottom: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                <span style={{ fontSize: '0.725rem', fontWeight: 700, color: '#166534', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  🔗 Master Cabin Sizing (Auto-Syncs Connected Parts):
                </span>
                <span style={{ fontSize: '0.675rem', color: '#15803d', fontWeight: 600 }}>
                  Editing Center or Sides automatically updates matching parts
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.5rem' }}>
                <div style={{ background: 'white', padding: '0.35rem 0.5rem', borderRadius: '6px', border: '1px solid #86efac' }}>
                  <span style={{ fontSize: '0.65rem', color: '#166534', display: 'block', fontWeight: 700 }}>
                    ↔️ Cabin Width (ft)
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <input
                      type="number"
                      step="0.1"
                      min="0.5"
                      style={{ width: '100%', border: 'none', fontSize: '0.875rem', fontWeight: 800, color: '#0f172a', padding: 0, outline: 'none' }}
                      value={currentCabinWidth}
                      onChange={e => handleMasterWidthChange(e.target.value)}
                    />
                    <span style={{ fontSize: '0.65rem', color: '#64748b' }}>ft</span>
                  </div>
                  <span style={{ fontSize: '0.6rem', color: '#15803d', display: 'block', marginTop: '1px' }}>
                    Center, Back, Top, Bottom
                  </span>
                </div>

                <div style={{ background: 'white', padding: '0.35rem 0.5rem', borderRadius: '6px', border: '1px solid #86efac' }}>
                  <span style={{ fontSize: '0.65rem', color: '#166534', display: 'block', fontWeight: 700 }}>
                    ↕️ Desk Depth (ft)
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <input
                      type="number"
                      step="0.1"
                      min="0.5"
                      style={{ width: '100%', border: 'none', fontSize: '0.875rem', fontWeight: 800, color: '#0f172a', padding: 0, outline: 'none' }}
                      value={currentCabinDepth}
                      onChange={e => handleMasterDepthChange(e.target.value)}
                    />
                    <span style={{ fontSize: '0.65rem', color: '#64748b' }}>ft</span>
                  </div>
                  <span style={{ fontSize: '0.6rem', color: '#15803d', display: 'block', marginTop: '1px' }}>
                    Center Depth & Sides Depth
                  </span>
                </div>

                <div style={{ background: 'white', padding: '0.35rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                  <span style={{ fontSize: '0.65rem', color: '#475569', display: 'block', fontWeight: 700 }}>
                    Partition Ht (ft)
                  </span>
                  <span style={{ fontSize: '0.875rem', fontWeight: 800, color: '#0f172a', display: 'block' }}>
                    {currentPartitionHeight} ft
                  </span>
                  <span style={{ fontSize: '0.6rem', color: '#64748b' }}>Sides Partition</span>
                </div>

                <div style={{ background: 'white', padding: '0.35rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                  <span style={{ fontSize: '0.65rem', color: '#475569', display: 'block', fontWeight: 700 }}>
                    Back Ht (ft)
                  </span>
                  <span style={{ fontSize: '0.875rem', fontWeight: 800, color: '#0f172a', display: 'block' }}>
                    {currentBackHeight} ft
                  </span>
                  <span style={{ fontSize: '0.6rem', color: '#64748b' }}>Back Support</span>
                </div>
              </div>
            </div>

            {/* CLEAN, PERFECT-FIT RESPONSIVE PARTS TABLE */}
            <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', borderRadius: '8px', border: '1px solid #e2e8f0', background: 'white' }}>
              <table style={{ width: '100%', minWidth: '580px', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                    <th style={{ padding: '0.5rem 0.6rem', width: '170px' }}>Part Component</th>
                    <th style={{ padding: '0.5rem 0.4rem', textAlign: 'center', width: '75px' }} title="Synced with Center, Back, Top, Bottom">
                      Width 🔗
                    </th>
                    <th style={{ padding: '0.5rem 0.4rem', textAlign: 'center', width: '75px' }} title="Center Depth syncs with Sides Depth">
                      Len/Depth 🔗
                    </th>
                    <th style={{ padding: '0.5rem 0.4rem', textAlign: 'center', width: '60px' }}>Area</th>
                    <th style={{ padding: '0.5rem 0.4rem', textAlign: 'center', width: '55px' }} title="Fixed base count per set">Fixed</th>
                    <th style={{ padding: '0.5rem 0.4rem', textAlign: 'center', width: '55px' }} title="Multiplier added per seat">Per Seat</th>
                    <th style={{ padding: '0.5rem 0.4rem', textAlign: 'center', width: '85px' }}>Total Pcs</th>
                    <th style={{ padding: '0.5rem 0.4rem', width: '32px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {parts.map((p, idx) => {
                    const color = COLOR_PALETTE[idx % COLOR_PALETTE.length];
                    const partArea = ((Number(p.w) || 0) * (Number(p.h) || 0));
                    
                    const currentSideS = deskType === 'double' ? seatsPerSide : Math.ceil(seats / 2);
                    const currentTotalS = deskType === 'double' ? seatsPerSide * 2 : seats;
                    const pcsPerSet = calcPartQty(p, currentTotalS, deskType, currentSideS);
                    const totalOrderPcs = pcsPerSet * sets;
                    const totalOrderSqFt = totalOrderPcs * partArea;

                    const isBack = p.role === 'back' || p.sharedBack || (p.n && p.n.toLowerCase().includes('back'));
                    const isCenter = (p.n || '').toLowerCase().includes('center');
                    const isSide = (p.n || '').toLowerCase().includes('side');

                    return (
                      <tr 
                        key={p.id || idx} 
                        style={{ 
                          borderBottom: '1px solid #f1f5f9',
                          backgroundColor: deskType === 'double' && isBack ? '#f0fdf4' : idx % 2 === 0 ? '#ffffff' : '#fafafa'
                        }}
                      >
                        {/* Part Name & Swatch */}
                        <td style={{ padding: '0.45rem 0.6rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <div
                              style={{
                                width: '20px',
                                height: '20px',
                                borderRadius: '4px',
                                backgroundColor: color[0],
                                border: `1.5px solid ${color[1]}`,
                                color: color[2],
                                fontSize: '0.65rem',
                                fontWeight: 800,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                              }}
                              title={`Color in 2D cutting preview: ${p.n}`}
                            >
                              P{idx + 1}
                            </div>
                            <input
                              type="text"
                              value={p.n}
                              onChange={e => handlePartChange(idx, 'n', e.target.value)}
                              style={{
                                width: '80px',
                                padding: '0.25rem 0.35rem',
                                border: '1px solid #cbd5e1',
                                borderRadius: '5px',
                                fontSize: '0.8rem',
                                fontWeight: 700,
                                color: '#0f172a'
                              }}
                            />
                            {deskType === 'double' && isBack && (
                              <span style={{ fontSize: '0.625rem', background: '#166534', color: 'white', padding: '1px 5px', borderRadius: '4px', fontWeight: 800, whiteSpace: 'nowrap' }}>
                                SHARED
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Width Input (Synced) */}
                        <td style={{ padding: '0.45rem 0.35rem', textAlign: 'center' }}>
                          <div style={{ position: 'relative', display: 'inline-block', width: '100%' }}>
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={p.w}
                              onChange={e => handlePartChange(idx, 'w', e.target.value)}
                              style={{
                                width: '56px',
                                padding: '0.25rem 0.2rem',
                                border: `1px solid ${autoSyncDimensions && (isCenter || isBack || (p.n || '').toLowerCase().includes('top') || (p.n || '').toLowerCase().includes('bottom')) ? '#86efac' : '#cbd5e1'}`,
                                borderRadius: '4px',
                                fontSize: '0.8rem',
                                textAlign: 'center',
                                fontWeight: 700,
                                backgroundColor: autoSyncDimensions && (isCenter || isBack || (p.n || '').toLowerCase().includes('top') || (p.n || '').toLowerCase().includes('bottom')) ? '#f0fdf4' : 'white'
                              }}
                            />
                          </div>
                        </td>

                        {/* Length/Depth Input (Synced) */}
                        <td style={{ padding: '0.45rem 0.35rem', textAlign: 'center' }}>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={p.h}
                            onChange={e => handlePartChange(idx, 'h', e.target.value)}
                            style={{
                              width: '56px',
                              padding: '0.25rem 0.2rem',
                              border: `1px solid ${autoSyncDimensions && isCenter ? '#86efac' : '#cbd5e1'}`,
                              borderRadius: '4px',
                              fontSize: '0.8rem',
                              textAlign: 'center',
                              fontWeight: 700,
                              backgroundColor: autoSyncDimensions && isCenter ? '#f0fdf4' : 'white'
                            }}
                          />
                        </td>

                        {/* Unit Area */}
                        <td style={{ padding: '0.45rem 0.35rem', textAlign: 'center', fontSize: '0.75rem', color: '#0f6e56', fontWeight: 700 }}>
                          {partArea.toFixed(1)}′²
                        </td>

                        {/* Fixed Qty */}
                        <td style={{ padding: '0.45rem 0.35rem', textAlign: 'center' }}>
                          <input
                            type="number"
                            step="1"
                            min="0"
                            value={p.f}
                            onChange={e => handlePartChange(idx, 'f', e.target.value)}
                            style={{ width: '42px', padding: '0.25rem 0.2rem', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '0.8rem', textAlign: 'center' }}
                            title="Fixed base count"
                          />
                        </td>

                        {/* Per Seat Multiplier */}
                        <td style={{ padding: '0.45rem 0.35rem', textAlign: 'center' }}>
                          <input
                            type="number"
                            step="1"
                            min="0"
                            value={p.s}
                            onChange={e => handlePartChange(idx, 's', e.target.value)}
                            style={{ width: '42px', padding: '0.25rem 0.2rem', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '0.8rem', textAlign: 'center' }}
                            title="Multiplier added per seat"
                          />
                        </td>

                        {/* Calculated Pcs for order */}
                        <td style={{ padding: '0.45rem 0.4rem', textAlign: 'center' }}>
                          <strong style={{ fontSize: '0.825rem', color: '#0f172a', display: 'block' }}>
                            {totalOrderPcs} pcs
                          </strong>
                          <span style={{ fontSize: '0.675rem', color: '#64748b' }}>
                            {totalOrderSqFt.toFixed(1)} sq ft
                          </span>
                        </td>

                        {/* Delete action */}
                        <td style={{ padding: '0.45rem 0.35rem', textAlign: 'center' }}>
                          {parts.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeletePart(idx)}
                              style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '0.2rem' }}
                              title="Delete component"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Separate Locker Parts Preview (if Locker Qty > 0) */}
            {calcResults.L > 0 && (
              <div style={{ marginTop: '0.75rem', padding: '0.6rem 0.75rem', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', fontSize: '0.78rem', color: '#166534' }}>
                <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Lock size={14} /> Separate Locker Parts ({calcResults.L * calcResults.N} Lockers total):
                </div>
                <div style={{ marginTop: '0.2rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <span>• L1 (2′ × 1′): <strong>{4 * calcResults.L * calcResults.N} pcs</strong> ({4 * calcResults.L} per set)</span>
                  <span>• L2 (1′ × 1′): <strong>{2 * calcResults.L * calcResults.N} pcs</strong> ({2 * calcResults.L} per set)</span>
                </div>
              </div>
            )}

            {/* Parts Summary & Shared Back Benefit Banner */}
            <div style={{ marginTop: '0.75rem', padding: '0.6rem 0.75rem', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ fontSize: '0.775rem', color: '#475569' }}>
                Total <strong>{totalPiecesInCurrentSet} pcs</strong> per set × {sets} set(s) = <strong>{totalPiecesInCurrentSet * sets} pcs</strong>
              </div>
              {calcResults.savedBackPcs > 0 && (
                <div style={{ fontSize: '0.75rem', color: '#166534', fontWeight: 700, background: '#dcfce7', padding: '2px 8px', borderRadius: '6px' }}>
                  🎉 Saved {calcResults.savedBackPcs} Back Panels ({calcResults.savedBackSqFt.toFixed(1)} sq ft) via Shared Back Support!
                </div>
              )}
            </div>
          </div>

          {/* Card 3: Material Board Rate & Cost Inputs */}
          <div style={cardStyle}>
            <h3 style={{ fontSize: '0.95rem', color: '#0f172a', margin: '0 0 1rem 0', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Calculator size={18} color="#0f6e56" /> Material Board & Cost Settings
            </h3>

            {/* Board Type Selection Buttons */}
            <label style={labelStyle}>Select Material Board Type</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', marginBottom: '1.15rem' }}>
              <button
                type="button"
                onClick={() => handleBoardSelect('baggas')}
                style={{
                  padding: '0.55rem 0.35rem',
                  border: boardType === 'baggas' ? '2px solid #0f6e56' : '1px solid #cbd5e1',
                  backgroundColor: boardType === 'baggas' ? '#e1f5ee' : '#f8fafc',
                  color: boardType === 'baggas' ? '#04342c' : '#475569',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  textAlign: 'center'
                }}
              >
                🪵 Baggas Board
                <div style={{ fontSize: '0.72rem', color: '#0f6e56', fontWeight: 800, marginTop: '2px' }}>₹{masterRates.baggas || 33} / sq ft</div>
              </button>
              <button
                type="button"
                onClick={() => handleBoardSelect('mdf')}
                style={{
                  padding: '0.55rem 0.35rem',
                  border: boardType === 'mdf' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                  backgroundColor: boardType === 'mdf' ? '#eff6ff' : '#f8fafc',
                  color: boardType === 'mdf' ? '#1e40af' : '#475569',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  textAlign: 'center'
                }}
              >
                📐 MDF Board
                <div style={{ fontSize: '0.72rem', color: '#2563eb', fontWeight: 800, marginTop: '2px' }}>₹{masterRates.mdf || 60} / sq ft</div>
              </button>
              <button
                type="button"
                onClick={() => handleBoardSelect('custom')}
                style={{
                  padding: '0.55rem 0.35rem',
                  border: boardType === 'custom' ? '2px solid #d97706' : '1px solid #cbd5e1',
                  backgroundColor: boardType === 'custom' ? '#fffbeb' : '#f8fafc',
                  color: boardType === 'custom' ? '#92400e' : '#475569',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  textAlign: 'center'
                }}
              >
                ✏️ Custom Rate
                <div style={{ fontSize: '0.72rem', color: '#d97706', fontWeight: 800, marginTop: '2px' }}>Manual Rate</div>
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
              <div>
                <label style={labelStyle}>Material Rate (/sq ft)</label>
                <input
                  type="number"
                  min="0"
                  style={inputStyle}
                  value={mr}
                  onChange={e => { setMr(e.target.value); setBoardType('custom'); }}
                />
              </div>
              <div>
                <label style={labelStyle}>Material Counted On</label>
                <select style={inputStyle} value={mb} onChange={e => setMb(e.target.value)}>
                  <option value="sheets">Full Sheets Bought</option>
                  <option value="used">Only Sq Ft Used</option>
                </select>
              </div>

              {/* Extra Material Inputs */}
              <div>
                <label style={labelStyle}>Extra Material (/seat)</label>
                <input type="number" min="0" style={inputStyle} value={em} onChange={e => setEm(e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Extra Material (/locker)</label>
                <input type="number" min="0" style={inputStyle} value={emLocker} onChange={e => setEmLocker(e.target.value)} />
              </div>

              {/* Labour Cost Inputs */}
              <div>
                <label style={labelStyle}>Labour Cost (/seat)</label>
                <input type="number" min="0" style={inputStyle} value={lab} onChange={e => setLab(e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Labour Cost (/locker)</label>
                <input type="number" min="0" style={inputStyle} value={labLocker} onChange={e => setLabLocker(e.target.value)} />
              </div>

              <div>
                <label style={labelStyle}>Import Transport (/sheet)</label>
                <input type="number" min="0" style={inputStyle} value={it} onChange={e => setIt(e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Other Fixed Cost (₹)</label>
                <input type="number" min="0" style={inputStyle} value={fx} onChange={e => setFx(e.target.value)} />
              </div>
              {/* Margin Selector: % Percentage vs ₹ Rate / Seat (Loaded from DB) */}
              <div style={{ gridColumn: 'span 2', backgroundColor: '#f0fdf4', padding: '0.65rem 0.75rem', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.35rem' }}>
                  <label style={{ ...labelStyle, margin: 0, color: '#166534', fontWeight: 700 }}>
                    💰 Profit Margin Mode (DB Backed)
                  </label>
                  <div style={{ display: 'flex', gap: '0.2rem', background: '#dcfce7', padding: '2px', borderRadius: '6px' }}>
                    <button
                      type="button"
                      onClick={() => setMarginType('percent')}
                      style={{
                        padding: '0.2rem 0.55rem',
                        border: 'none',
                        borderRadius: '4px',
                        backgroundColor: marginType === 'percent' ? '#166534' : 'transparent',
                        color: marginType === 'percent' ? 'white' : '#166534',
                        fontSize: '0.725rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      % Percent
                    </button>
                    <button
                      type="button"
                      onClick={() => setMarginType('rate')}
                      style={{
                        padding: '0.2rem 0.55rem',
                        border: 'none',
                        borderRadius: '4px',
                        backgroundColor: marginType === 'rate' ? '#166534' : 'transparent',
                        color: marginType === 'rate' ? 'white' : '#166534',
                        fontSize: '0.725rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      ₹ Rate / Seat
                    </button>
                  </div>
                </div>

                {marginType === 'percent' ? (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        style={{ ...inputStyle, fontWeight: 700, borderColor: '#86efac' }}
                        value={mg}
                        onChange={e => setMg(e.target.value)}
                        placeholder="Margin %"
                      />
                      <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#166534' }}>%</span>
                    </div>
                    <span style={{ fontSize: '0.675rem', color: '#166534', marginTop: '3px', display: 'block' }}>
                      Total Margin: {mFmt(calcResults.marginAmount)} ({mFmt(calcResults.marginPerSeat)}/seat profit)
                    </span>
                  </div>
                ) : (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#166534' }}>₹</span>
                      <input
                        type="number"
                        min="0"
                        step="10"
                        style={{ ...inputStyle, fontWeight: 700, borderColor: '#86efac' }}
                        value={mgRate}
                        onChange={e => setMgRate(e.target.value)}
                        placeholder="Margin per seat"
                      />
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#166534', whiteSpace: 'nowrap' }}>/ seat</span>
                    </div>
                    <span style={{ fontSize: '0.675rem', color: '#166534', marginTop: '3px', display: 'block' }}>
                      Total Margin: {calcResults.seatsAll} seats × ₹{mgRate} = <strong>{mFmt(calcResults.marginAmount)}</strong> ({calcResults.marginPerc.toFixed(1)}% equivalent)
                    </span>
                  </div>
                )}
              </div>
              <div>
                <label style={labelStyle}>GST %</label>
                <input type="number" min="0" style={inputStyle} value={gst} onChange={e => setGst(e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Advance %</label>
                <input type="number" min="0" max="100" style={inputStyle} value={adv} onChange={e => setAdv(e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Already Received (₹)</label>
                <input type="number" min="0" style={inputStyle} value={rec} onChange={e => setRec(e.target.value)} />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Visual Layout, Advance Banner & Commercial Breakdown */}
        <div>
          {/* Key Stats Bar */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.65rem', marginBottom: '1.25rem' }}>
            <div style={{ backgroundColor: 'white', padding: '0.75rem', borderRadius: '10px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '0.7rem', color: '#64748b', display: 'block' }}>Total Pieces</span>
              <strong style={{ fontSize: '1.2rem', color: '#0f172a' }}>{calcResults.totalPieces}</strong>
            </div>
            <div style={{ backgroundColor: 'white', padding: '0.75rem', borderRadius: '10px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '0.7rem', color: '#64748b', display: 'block' }}>Sheets Needed</span>
              <strong style={{ fontSize: '1.2rem', color: '#0f6e56' }}>{calcResults.nS}</strong>
            </div>
            <div style={{ backgroundColor: 'white', padding: '0.75rem', borderRadius: '10px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '0.7rem', color: '#64748b', display: 'block' }}>Used Sq Ft</span>
              <strong style={{ fontSize: '1.2rem', color: '#2563eb' }}>{calcResults.usedSqFt.toFixed(1)}</strong>
            </div>
            <div style={{ backgroundColor: 'white', padding: '0.75rem', borderRadius: '10px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '0.7rem', color: '#64748b', display: 'block' }}>Leftover Sq Ft</span>
              <strong style={{ fontSize: '1.2rem', color: '#d97706' }}>{calcResults.leftoverSqFt.toFixed(1)}</strong>
            </div>
          </div>

          {/* Big Advance Banner & Customer WhatsApp CTA */}
          <div style={{ backgroundColor: '#e1f5ee', border: '2px solid #0f6e56', borderRadius: '12px', padding: '1.15rem', marginBottom: '1.25rem', textAlign: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: '#0f6e56', fontWeight: 600 }}>ADVANCE TO ASK FROM CUSTOMER</span>
            <strong style={{ display: 'block', fontSize: '2.1rem', color: '#04342c', fontWeight: 800, margin: '0.2rem 0' }}>
              {mFmt(calcResults.advanceDue)}
            </strong>
            <span style={{ fontSize: '0.78rem', color: '#0f6e56', display: 'block', marginBottom: '0.75rem' }}>
              {calcResults.advanceRec > 0 ? `Total Advance: ${mFmt(calcResults.advanceAsked)} (Already received: ${mFmt(calcResults.advanceRec)})` : `${calcResults.advPerc}% of Total Price (${mFmt(calcResults.totalSellingPrice)})`}
            </span>

            <button
              type="button"
              onClick={() => setShowWhatsAppModal(true)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                padding: '0.8rem 1.25rem',
                backgroundColor: '#10b981',
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                fontSize: '0.925rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(16,185,129,0.3)'
              }}
            >
              <Send size={17} /> Finalize & Send Quote to Customer (WhatsApp)
            </button>
          </div>

          {/* Sheet Visual Cutting Results */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.4rem' }}>
              <h3 style={{ fontSize: '0.95rem', color: '#0f172a', margin: 0, fontWeight: 700 }}>
                Cutting Layout Preview ({calcResults.nS} Sheets)
              </h3>
              <span style={{ fontSize: '0.75rem', color: '#0f6e56', fontWeight: 700 }}>
                Efficiency: {calcResults.usagePercent.toFixed(1)}%
              </span>
            </div>
            <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '0 0 0.85rem 0' }}>
              Total Sheet area {calcResults.totalSheetSqFt.toFixed(1)} sq ft ({calcResults.nS} × {calcResults.sheetArea} sq ft).
            </p>

            {calcResults.skip > 0 && (
              <div style={{ padding: '0.5rem 0.75rem', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '6px', color: '#b91c1c', fontSize: '0.8rem', marginBottom: '1rem' }}>
                ⚠️ {calcResults.skip} piece(s) are larger than sheet size ({calcResults.W}′ × {calcResults.H}′) and could not fit!
              </div>
            )}

            {calcResults.list.slice(0, 10).map((sheet, sIdx) => {
              const count = calcResults.counts[sIdx];
              const sheetUsed = area(sheet);
              const sheetLeft = calcResults.sheetArea - sheetUsed;
              const scale = 320 / calcResults.W;

              return (
                <div key={sIdx} style={{ marginBottom: '1.15rem', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.75rem', backgroundColor: '#f8fafc' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600, color: '#0f172a', marginBottom: '0.35rem' }}>
                    <span>Sheet {sIdx + 1} {count > 1 ? `(Make ${count} sheets like this)` : ''}</span>
                    <span style={{ color: '#64748b' }}>Used: {sheetUsed.toFixed(1)} / Leftover: {sheetLeft.toFixed(1)} sq ft</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#475569', marginBottom: '0.5rem' }}>
                    {cutsSummary(sheet)}
                  </div>

                  {/* Canvas Container */}
                  <div style={{
                    position: 'relative',
                    width: '100%',
                    height: `${calcResults.H * scale}px`,
                    border: '2px solid #334155',
                    borderRadius: '4px',
                    backgroundColor: '#ffffff',
                    backgroundImage: 'linear-gradient(to right, rgba(203, 213, 225, 0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(203, 213, 225, 0.4) 1px, transparent 1px)',
                    backgroundSize: `${scale}px ${scale}px`,
                    overflow: 'hidden'
                  }}>
                    {sheet.map((p, pIdx) => {
                      const color = COLOR_PALETTE[p.c % COLOR_PALETTE.length];
                      const px = p.x * scale;
                      const py = p.y * scale;
                      const pw = p.w * scale;
                      const ph = p.h * scale;

                      return (
                        <div
                          key={pIdx}
                          title={`${p.n} ${p.w}′ × ${p.h}′`}
                          style={{
                            position: 'absolute',
                            left: `${px}px`,
                            top: `${py}px`,
                            width: `${pw}px`,
                            height: `${ph}px`,
                            backgroundColor: color[0],
                            border: `1px solid ${color[1]}`,
                            color: color[2],
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: `${Math.max(9, Math.min(12, Math.min(pw, ph) / 2.4))}px`,
                            fontWeight: 'bold',
                            boxSizing: 'border-box',
                            overflow: 'hidden',
                            lineHeight: 1.1
                          }}
                        >
                          {pw >= 16 && ph >= 12 && <span>{p.n}</span>}
                          {pw >= 50 && ph >= 28 && <span style={{ fontSize: '8px', fontWeight: 'normal', opacity: 0.85 }}>{p.w}′×{p.h}′</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Complete Commercial Breakdown Table - ACCURATELY DISPLAYING 6 SEATS FOR 3-SEATER BOTH-SIDE */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem', marginBottom: '0.85rem' }}>
              <h3 style={{ fontSize: '0.95rem', color: '#0f172a', margin: 0, fontWeight: 700 }}>
                Full Commercial Breakdown
              </h3>
              <span style={{ fontSize: '0.78rem', background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: '6px', fontWeight: 800 }}>
                {calcResults.seatsAll} Total Seats {calcResults.deskType === 'double' ? `(${calcResults.seatsPerSide}+${calcResults.seatsPerSide} Both-Side)` : ''}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0', borderBottom: '1px dashed #e2e8f0' }}>
                <span>Material ({boardType === 'baggas' ? 'Baggas' : boardType === 'mdf' ? 'MDF' : 'Custom'} - {calcResults.matSqFt.toFixed(1)} sq ft × {mFmt(calcResults.materialRate)})</span>
                <b>{mFmt(calcResults.matCost)}</b>
              </div>
              {calcResults.importCost > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0', borderBottom: '1px dashed #e2e8f0' }}>
                  <span>Import Transport ({calcResults.nS} sheets)</span>
                  <b>{mFmt(calcResults.importCost)}</b>
                </div>
              )}

              {/* Extra Material Detailed Breakdown using EXACT total seats (e.g. 6 seats for 3 both-side) */}
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0', borderBottom: '1px dashed #e2e8f0' }}>
                <span>
                  Extra Material (<strong>{calcResults.seatsAll} seats</strong> × {mFmt(em)}
                  {calcResults.lockersAll > 0 ? ` + ${calcResults.lockersAll} lockers × ${mFmt(emLocker)}` : ''})
                </span>
                <b>{mFmt(calcResults.extraMatCost)}</b>
              </div>

              {/* Labour Cost Detailed Breakdown using EXACT total seats (e.g. 6 seats for 3 both-side) */}
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0', borderBottom: '1px dashed #e2e8f0' }}>
                <span>
                  Labour Cost (<strong>{calcResults.seatsAll} seats</strong> × {mFmt(lab)}
                  {calcResults.lockersAll > 0 ? ` + ${calcResults.lockersAll} lockers × ${mFmt(labLocker)}` : ''})
                </span>
                <b>{mFmt(calcResults.labourCost)}</b>
              </div>

              {calcResults.fixedCost > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0', borderBottom: '1px dashed #e2e8f0' }}>
                  <span>Other Fixed Cost</span>
                  <b>{mFmt(calcResults.fixedCost)}</b>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', borderBottom: '1px solid #cbd5e1', fontWeight: 600, color: '#334155' }}>
                <span>Base Total Cost</span>
                <span>{mFmt(calcResults.baseTotalCost)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0.6rem', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', color: '#166534', fontWeight: 700, margin: '0.35rem 0' }}>
                <span>💰 Mera Margin (Profit - {calcResults.marginPerc}%)</span>
                <div style={{ textAlign: 'right' }}>
                  <span>{mFmt(calcResults.marginAmount)}</span>
                  <div style={{ fontSize: '0.725rem', fontWeight: 600, color: '#15803d' }}>
                    ({mFmt(calcResults.marginPerSeat)} / seat)
                  </div>
                </div>
              </div>
              {calcResults.gstPerc > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0', borderBottom: '1px dashed #e2e8f0' }}>
                  <span>GST ({calcResults.gstPerc}%)</span>
                  <b>{mFmt(calcResults.gstAmount)}</b>
                </div>
              )}
              <div style={{ padding: '0.65rem 0.75rem', backgroundColor: '#e1f5ee', border: '2px solid #0f6e56', borderRadius: '10px', margin: '0.5rem 0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#04342c' }}>Selling Price</span>
                  <strong style={{ fontSize: '1.3rem', fontWeight: 800, color: '#04342c' }}>{mFmt(calcResults.totalSellingPrice)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.4rem', paddingTop: '0.4rem', borderTop: '1px dashed #0f6e56', fontSize: '0.85rem' }}>
                  <span style={{ color: '#0f6e56', fontWeight: 700 }}>
                    Price per Seat (Sell / Cost):
                  </span>
                  <span style={{ fontWeight: 800 }}>
                    <span style={{ color: '#0f6e56' }}>{mFmt(calcResults.pricePerSeat)} (Sell)</span>
                    <span style={{ color: '#64748b', margin: '0 5px' }}>/</span>
                    <span style={{ color: '#b45309' }}>{mFmt(calcResults.baseCostPerSeat)} (Cost)</span>
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0', color: '#0f6e56', fontWeight: 700, fontSize: '0.85rem' }}>
                <span>• Price per Seat (Sell) [{calcResults.seatsAll} seats]</span>
                <b>{mFmt(calcResults.pricePerSeat)} / seat</b>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0', color: '#b45309', fontWeight: 700, fontSize: '0.85rem' }}>
                <span>• Price per Seat (Cost) [{calcResults.seatsAll} seats]</span>
                <b>{mFmt(calcResults.baseCostPerSeat)} / seat</b>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0', color: '#166534', fontWeight: 600, fontSize: '0.8rem', borderBottom: '1px dashed #cbd5e1', paddingBottom: '0.4rem' }}>
                <span>• Net Margin Profit / Seat</span>
                <b>+{mFmt(calcResults.marginPerSeat)} / seat</b>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0', color: '#64748b' }}>
                <span>Price per Sq Ft Used</span>
                <b>{mFmt(calcResults.totalSellingPrice / Math.max(1, calcResults.usedSqFt))}</b>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', borderTop: '1px solid #e2e8f0', color: '#2563eb', fontWeight: 600 }}>
                <span>Total Advance ({calcResults.advPerc}%)</span>
                <span>{mFmt(calcResults.advanceAsked)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0', color: '#475569' }}>
                <span>Balance After Advance</span>
                <b>{mFmt(calcResults.balanceRemaining)}</b>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Centralized Cloud Rate Master Modal */}
      {showRateMaster && (
        <RateMasterModal
          onClose={() => setShowRateMaster(false)}
          onRatesUpdated={(newRates) => {
            setMasterRates(newRates);
            if (boardType === 'baggas') setMr(newRates.baggas);
            else if (boardType === 'mdf') setMr(newRates.mdf);
            setEm(newRates.extraSeat);
            setEmLocker(newRates.extraLocker);
            setLab(newRates.labourSeat);
            setLabLocker(newRates.labourLocker);
            if (newRates.marginType) setMarginType(newRates.marginType);
            if (newRates.margin !== undefined) setMg(newRates.margin);
            if (newRates.marginRate !== undefined) setMgRate(newRates.marginRate);
            setGst(newRates.gst);
            setAdv(newRates.advance);
            setIt(newRates.transport);
          }}
        />
      )}

      {/* Customer WhatsApp Quotation & Negotiation Modal */}
      {showWhatsAppModal && (
        <CuttingWhatsAppShareModal
          calcResults={calcResults}
          boardType={boardType}
          onClose={() => setShowWhatsAppModal(false)}
        />
      )}
    </div>
  );
};

export default SeatSetCuttingModule;
