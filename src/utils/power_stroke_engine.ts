import getStroke from 'perfect-freehand';

export interface DiemXuongSong {
  x: number;
  y: number;
  ban_kinh: number;
}

export interface ChuoiNetXuongSong {
  diem: DiemXuongSong[];
  khep_kin: boolean;
}

export interface CauHinhPowerStroke {
  /** Muc do gian luoc RDP va lam muot duong cong (0.2..6.0). */
  do_muot_net: number;
  /** He so nhan ty le do day net (0.4..2.4). */
  he_so_do_day: number;
  /** Do vuot nhon o dau net (0..45). */
  do_vuot_nhon_dau: number;
  /** Do vuot nhon o cuoi net (0..45). */
  do_vuot_nhon_cuoi: number;
  /** Muc do chenh lech net thanh - net dam / thinning (-0.4..0.95). */
  bu_net_toi_thieu: number;
  /** Nguong cat tia nhanh rac ngan do rang cua pixel (px). */
  khu_nhieu_nhanh_px: number;
  /** Gioi han kich thuoc xu ly khung xuong de khong treo giao dien. */
  do_phan_giai_toi_da: number;
}

export const CAU_HINH_POWER_STROKE_MAC_DINH: CauHinhPowerStroke = {
  do_muot_net: 1.5,
  he_so_do_day: 1.0,
  do_vuot_nhon_dau: 12,
  do_vuot_nhon_cuoi: 12,
  bu_net_toi_thieu: 0.45,
  khu_nhieu_nhanh_px: 4,
  do_phan_giai_toi_da: 520,
};

export interface DuLieuXuongSongCache {
  chieu_rong_xu_ly: number;
  chieu_cao_xu_ly: number;
  ty_le_nguoc: number;
  cac_chuoi: ChuoiNetXuongSong[];
  cac_cham_tron: DiemXuongSong[];
  ban_kinh_max: number;
  ban_kinh_trung_vi: number;
}

/**
 * Buoc 1: Chuyen du lieu anh RGBA sang mang nhi phan (1 = net muc, 0 = nen trang).
 */
export function nhi_phan_hoa_anh(
  du_lieu_rgba: Uint8ClampedArray,
  rong: number,
  cao: number,
  nguong_sang: number,
  dao_nguoc: boolean
): Uint8Array {
  const tong = rong * cao;
  const mat_na = new Uint8Array(tong);
  const thr = Math.max(0, Math.min(255, nguong_sang));

  for (let i = 0; i < tong; i++) {
    const p = i * 4;
    const alpha = du_lieu_rgba[p + 3] / 255;
    if (alpha < 0.12) {
      mat_na[i] = dao_nguoc ? 1 : 0;
      continue;
    }
    const r = du_lieu_rgba[p] * alpha + 255 * (1 - alpha);
    const g = du_lieu_rgba[p + 1] * alpha + 255 * (1 - alpha);
    const b = du_lieu_rgba[p + 2] * alpha + 255 * (1 - alpha);
    const do_sang = 0.299 * r + 0.587 * g + 0.114 * b;
    const la_toi = do_sang <= thr;
    mat_na[i] = dao_nguoc ? (la_toi ? 0 : 1) : la_toi ? 1 : 0;
  }

  return mat_na;
}

/**
 * Thuat toan bien doi khoang cach 1D theo parabol (Felzenszwalb & Huttenlocher).
 */
function bien_doi_khoang_cach_1d(
  f: Float64Array,
  n: number,
  v: Int32Array,
  z: Float64Array,
  d: Float64Array
): void {
  let k = 0;
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;

  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (k > 0 && s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }

  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const dx = q - v[k];
    d[q] = dx * dx + f[v[k]];
  }
}

/**
 * Buoc 3: Tinh Euclidean Distance Transform (ban kinh do day thuc te tai moi diem net muc).
 * Do phuc tap tuyen tinh O(rong * cao), chay cuc nhanh tren trinh duyet.
 */
export function tinh_bien_doi_khoang_cach(
  mat_na_muc: Uint8Array,
  rong: number,
  cao: number
): Float32Array {
  const INF = 1e12;
  const tong = rong * cao;
  const binh_phuong = new Float64Array(tong);

  for (let i = 0; i < tong; i++) {
    // 0 tai nen, vo cung tai net muc de do khoang cach toi nen gan nhat
    binh_phuong[i] = mat_na_muc[i] === 1 ? INF : 0;
  }

  const max_dim = Math.max(rong, cao);
  const f = new Float64Array(max_dim);
  const d = new Float64Array(max_dim);
  const z = new Float64Array(max_dim + 1);
  const v = new Int32Array(max_dim);

  // Luot 1: theo cot (y)
  for (let x = 0; x < rong; x++) {
    for (let y = 0; y < cao; y++) {
      f[y] = binh_phuong[y * rong + x];
    }
    bien_doi_khoang_cach_1d(f, cao, v, z, d);
    for (let y = 0; y < cao; y++) {
      binh_phuong[y * rong + x] = d[y];
    }
  }

  // Luot 2: theo hang (x)
  for (let y = 0; y < cao; y++) {
    const off = y * rong;
    for (let x = 0; x < rong; x++) {
      f[x] = binh_phuong[off + x];
    }
    bien_doi_khoang_cach_1d(f, rong, v, z, d);
    for (let x = 0; x < rong; x++) {
      binh_phuong[off + x] = d[x];
    }
  }

  const ban_kinh = new Float32Array(tong);
  for (let i = 0; i < tong; i++) {
    ban_kinh[i] = mat_na_muc[i] === 1 ? Math.max(0.5, Math.sqrt(binh_phuong[i])) : 0;
  }
  return ban_kinh;
}

/**
 * Buoc 2: Thuat toan lam manh Zhang-Suen rut gon mang muc thanh xuong song 1px.
 */
export function lam_manh_zhang_suen(
  mat_na_goc: Uint8Array,
  rong: number,
  cao: number,
  so_vong_toi_da = 120
): Uint8Array {
  const img = new Uint8Array(mat_na_goc);
  const can_xoa: number[] = [];

  // Danh sach diem muc dang hoat dong de tranh quet vung trang du thua
  let diem_hoat_dong: number[] = [];
  for (let y = 1; y < cao - 1; y++) {
    const off = y * rong;
    for (let x = 1; x < rong - 1; x++) {
      const idx = off + x;
      if (img[idx] === 1) diem_hoat_dong.push(idx);
    }
  }

  for (let vong = 0; vong < so_vong_toi_da && diem_hoat_dong.length > 0; vong++) {
    let co_thay_doi = false;

    for (let buoc = 0; buoc < 2; buoc++) {
      can_xoa.length = 0;

      for (let i = 0; i < diem_hoat_dong.length; i++) {
        const idx = diem_hoat_dong[i];
        if (img[idx] === 0) continue;

        const p2 = img[idx - rong];
        const p3 = img[idx - rong + 1];
        const p4 = img[idx + 1];
        const p5 = img[idx + rong + 1];
        const p6 = img[idx + rong];
        const p7 = img[idx + rong - 1];
        const p8 = img[idx - 1];
        const p9 = img[idx - rong - 1];

        const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
        if (B < 2 || B > 6) continue;

        let A = 0;
        if (p2 === 0 && p3 === 1) A++;
        if (p3 === 0 && p4 === 1) A++;
        if (p4 === 0 && p5 === 1) A++;
        if (p5 === 0 && p6 === 1) A++;
        if (p6 === 0 && p7 === 1) A++;
        if (p7 === 0 && p8 === 1) A++;
        if (p8 === 0 && p9 === 1) A++;
        if (p9 === 0 && p2 === 1) A++;
        if (A !== 1) continue;

        if (buoc === 0) {
          if (p2 * p4 * p6 === 0 && p4 * p6 * p8 === 0) {
            can_xoa.push(idx);
          }
        } else {
          if (p2 * p4 * p8 === 0 && p2 * p6 * p8 === 0) {
            can_xoa.push(idx);
          }
        }
      }

      if (can_xoa.length > 0) {
        co_thay_doi = true;
        for (let k = 0; k < can_xoa.length; k++) {
          img[can_xoa[k]] = 0;
        }
      }
    }

    if (!co_thay_doi) break;

    // Thu gon danh sach diem hoat dong
    const tiep_theo: number[] = [];
    for (let i = 0; i < diem_hoat_dong.length; i++) {
      const idx = diem_hoat_dong[i];
      if (img[idx] === 1) tiep_theo.push(idx);
    }
    diem_hoat_dong = tiep_theo;
  }

  return img;
}

function tao_khoa_canh(a: number, b: number): string {
  return a < b ? `${a}_${b}` : `${b}_${a}`;
}

/**
 * Lay lang gieng 8-huong da loc bo canh cheo du thua (staircase elbow).
 * Neu 2 diem nam cheo nhau da duoc noi qua 1 diem truc giao (N/E/S/W) thi bo qua canh cheo do
 * de duong cong va vong kin luon giu bac = 2 thay vi bi tach vun tai khuyu 1px.
 */
function lay_lang_gieng_khong_cheo_thua(
  idx: number,
  xuong_song: Uint8Array,
  rong: number,
  cao: number
): number[] {
  const y = Math.floor(idx / rong);
  const x = idx - y * rong;
  const co = (dx: number, dy: number): boolean => {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= rong || ny >= cao) return false;
    return xuong_song[ny * rong + nx] === 1;
  };

  const n = co(0, -1);
  const e = co(1, 0);
  const s = co(0, 1);
  const w = co(-1, 0);
  const kq: number[] = [];

  if (n) kq.push((y - 1) * rong + x);
  if (e) kq.push(y * rong + (x + 1));
  if (s) kq.push((y + 1) * rong + x);
  if (w) kq.push(y * rong + (x - 1));

  // Chi giu canh cheo khi khong co diem truc giao bac cau
  if (!n && !e && co(1, -1)) kq.push((y - 1) * rong + (x + 1));
  if (!e && !s && co(1, 1)) kq.push((y + 1) * rong + (x + 1));
  if (!s && !w && co(-1, 1)) kq.push((y + 1) * rong + (x - 1));
  if (!w && !n && co(-1, -1)) kq.push((y - 1) * rong + (x - 1));

  return kq;
}

function tinh_do_dai_chuoi(chuoi: DiemXuongSong[]): number {
  let tong = 0;
  for (let i = 1; i < chuoi.length; i++) {
    const dx = chuoi[i].x - chuoi[i - 1].x;
    const dy = chuoi[i].y - chuoi[i - 1].y;
    tong += Math.hypot(dx, dy);
  }
  return tong;
}

/**
 * Buoc 4a: Gom cac pixel xuong song 1px thanh cac chuoi net (polylines) lien tuc.
 * Tach sach tai nut giao (degree >= 3), giu nguyen vong kin (loop) va tia nhanh rac nho.
 */
export function nhom_chuoi_xuong_song(
  xuong_song: Uint8Array,
  edt: Float32Array,
  rong: number,
  cao: number,
  ty_le_nguoc = 1,
  khu_nhieu_nhanh_px = 4
): { cac_chuoi: ChuoiNetXuongSong[]; cac_cham_tron: DiemXuongSong[] } {
  const tong = rong * cao;
  const bac = new Uint8Array(tong);
  const tap_diem: number[] = [];

  for (let i = 0; i < tong; i++) {
    if (xuong_song[i] !== 1) continue;
    const nb = lay_lang_gieng_khong_cheo_thua(i, xuong_song, rong, cao);
    bac[i] = nb.length;
    tap_diem.push(i);
  }

  const da_di_canh = new Set<string>();
  const cac_chuoi_tho: { diem_idx: number[]; khep_kin: boolean }[] = [];
  const cac_cham_tron: DiemXuongSong[] = [];

  const tao_diem = (idx: number): DiemXuongSong => {
    const y = Math.floor(idx / rong);
    const x = idx - y * rong;
    return {
      x: (x + 0.5) * ty_le_nguoc,
      y: (y + 0.5) * ty_le_nguoc,
      ban_kinh: Math.max(0.5, edt[idx]) * ty_le_nguoc,
    };
  };

  // Luu cac cham co lap (degree === 0), vi du con nguoi mat / dau cham nho
  for (let i = 0; i < tap_diem.length; i++) {
    const idx = tap_diem[i];
    if (bac[idx] === 0) {
      const d = tao_diem(idx);
      if (d.ban_kinh >= 0.8) cac_cham_tron.push(d);
    }
  }

  const do_chuoi_tu_canh = (start: number, next: number): number[] => {
    const path = [start, next];
    da_di_canh.add(tao_khoa_canh(start, next));
    let prev = start;
    let curr = next;
    let buoc_an_toan = tong;

    while (buoc_an_toan-- > 0) {
      if (curr === start || bac[curr] !== 2) break;
      const nb = lay_lang_gieng_khong_cheo_thua(curr, xuong_song, rong, cao);
      // Chon diem chua di (khac prev)
      let ke_tiep = -1;
      for (let i = 0; i < nb.length; i++) {
        if (nb[i] !== prev && !da_di_canh.has(tao_khoa_canh(curr, nb[i]))) {
          ke_tiep = nb[i];
          break;
        }
      }
      if (ke_tiep === -1) break;
      da_di_canh.add(tao_khoa_canh(curr, ke_tiep));
      path.push(ke_tiep);
      prev = curr;
      curr = ke_tiep;
    }
    return path;
  };

  // 1) Quet tu dau mut (bac === 1) va nut giao (bac >= 3)
  for (let i = 0; i < tap_diem.length; i++) {
    const idx = tap_diem[i];
    if (bac[idx] === 0 || bac[idx] === 2) continue;
    const nb = lay_lang_gieng_khong_cheo_thua(idx, xuong_song, rong, cao);
    for (let j = 0; j < nb.length; j++) {
      const next = nb[j];
      const key = tao_khoa_canh(idx, next);
      if (da_di_canh.has(key)) continue;
      const path = do_chuoi_tu_canh(idx, next);
      cac_chuoi_tho.push({
        diem_idx: path,
        khep_kin: path.length >= 3 && path[0] === path[path.length - 1],
      });
    }
  }

  // 2) Quet cac vong kin thuan tuy (toan bo diem deu co bac === 2)
  for (let i = 0; i < tap_diem.length; i++) {
    const idx = tap_diem[i];
    if (bac[idx] !== 2) continue;
    const nb = lay_lang_gieng_khong_cheo_thua(idx, xuong_song, rong, cao);
    for (let j = 0; j < nb.length; j++) {
      const next = nb[j];
      const key = tao_khoa_canh(idx, next);
      if (da_di_canh.has(key)) continue;
      const path = do_chuoi_tu_canh(idx, next);
      const is_closed = path.length >= 3 && (path[0] === path[path.length - 1] || nb.includes(path[path.length - 1]));
      if (is_closed && path[0] !== path[path.length - 1]) {
        path.push(path[0]);
      }
      cac_chuoi_tho.push({
        diem_idx: path,
        khep_kin: is_closed,
      });
    }
  }

  // Loc bo cac nhanh gai ngan (spur) do rang cua pixel
  const min_len_px = Math.max(1.5, khu_nhieu_nhanh_px);
  const cac_chuoi: ChuoiNetXuongSong[] = [];

  for (let i = 0; i < cac_chuoi_tho.length; i++) {
    const { diem_idx, khep_kin } = cac_chuoi_tho[i];
    const diem = diem_idx.map(tao_diem);
    if (diem.length < 2) continue;

    const dau_bac = bac[diem_idx[0]];
    const cuoi_bac = bac[diem_idx[diem_idx.length - 1]];
    const la_gai_rac =
      !khep_kin &&
      diem_idx.length <= min_len_px + 1 &&
      ((dau_bac === 1 && cuoi_bac >= 3) || (cuoi_bac === 1 && dau_bac >= 3));
    if (la_gai_rac) continue;

    const do_dai_px = tinh_do_dai_chuoi(diem) / Math.max(0.01, ty_le_nguoc);
    if (!khep_kin && do_dai_px < 1.5 && diem.length <= 2) {
      // Doi thanh cham tron nho thay vi bo mat chi tiet
      if (diem[0].ban_kinh >= 1.1) cac_cham_tron.push(diem[0]);
      continue;
    }

    cac_chuoi.push({ diem, khep_kin });
  }

  return { cac_chuoi, cac_cham_tron };
}

function khoang_cach_vuong_goc_binh_phuong(
  p: DiemXuongSong,
  a: DiemXuongSong,
  b: DiemXuongSong
): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len_sq = dx * dx + dy * dy;
  if (len_sq <= 1e-9) {
    const px = p.x - a.x;
    const py = p.y - a.y;
    return px * px + py * py;
  }
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len_sq;
  t = Math.max(0, Math.min(1, t));
  const proj_x = a.x + t * dx;
  const proj_y = a.y + t * dy;
  const ex = p.x - proj_x;
  const ey = p.y - proj_y;
  return ex * ex + ey * ey;
}

/**
 * Buoc 4b: Gian luoc diem neo bang thuat toan Ramer-Douglas-Peucker (phien ban lap an toan).
 */
export function lam_muot_rdp(
  cac_diem: DiemXuongSong[],
  epsilon: number
): DiemXuongSong[] {
  const n = cac_diem.length;
  if (n <= 2 || epsilon <= 0) return cac_diem;

  const eps_sq = epsilon * epsilon;
  const giu_lai = new Uint8Array(n);
  giu_lai[0] = 1;
  giu_lai[n - 1] = 1;

  const ngan_xep: [number, number][] = [[0, n - 1]];
  while (ngan_xep.length > 0) {
    const [dau, cuoi] = ngan_xep.pop()!;
    if (cuoi <= dau + 1) continue;

    let max_d_sq = -1;
    let vi_tri_max = -1;
    const a = cac_diem[dau];
    const b = cac_diem[cuoi];

    for (let i = dau + 1; i < cuoi; i++) {
      const d_sq = khoang_cach_vuong_goc_binh_phuong(cac_diem[i], a, b);
      if (d_sq > max_d_sq) {
        max_d_sq = d_sq;
        vi_tri_max = i;
      }
    }

    if (max_d_sq > eps_sq && vi_tri_max !== -1) {
      giu_lai[vi_tri_max] = 1;
      ngan_xep.push([dau, vi_tri_max], [vi_tri_max, cuoi]);
    }
  }

  const kq: DiemXuongSong[] = [];
  for (let i = 0; i < n; i++) {
    if (giu_lai[i] === 1) kq.push(cac_diem[i]);
  }
  return kq;
}

/**
 * Lam muot toa do (x, y) va ban kinh bang loc trung binh truot Laplacian.
 */
function lam_muot_toa_do_va_ban_kinh(
  cac_diem: DiemXuongSong[],
  khep_kin: boolean,
  so_luot: number
): DiemXuongSong[] {
  const n = cac_diem.length;
  if (n < 3 || so_luot <= 0) return cac_diem;

  let cur = cac_diem.map((p) => ({ ...p }));
  for (let pass = 0; pass < so_luot; pass++) {
    const next = cur.map((p) => ({ ...p }));
    for (let i = 0; i < n; i++) {
      if (!khep_kin && (i === 0 || i === n - 1)) continue;
      const p0 = cur[(i - 1 + n) % n];
      const p1 = cur[i];
      const p2 = cur[(i + 1) % n];
      next[i] = {
        x: p0.x * 0.25 + p1.x * 0.5 + p2.x * 0.25,
        y: p0.y * 0.25 + p1.y * 0.5 + p2.y * 0.25,
        ban_kinh: p0.ban_kinh * 0.25 + p1.ban_kinh * 0.5 + p2.ban_kinh * 0.25,
      };
    }
    cur = next;
  }
  return cur;
}

function lam_tron(so: number, thap_phan = 1): string {
  if (!Number.isFinite(so)) return '0';
  const he_so = Math.pow(10, thap_phan);
  return String(Math.round(so * he_so) / he_so);
}

/**
 * Loai bo cac diem trung lap lien tiep (khoang cach < nguong) tren duong bao khep kin.
 */
function loai_diem_trung_lap_duong_bao(
  diem_bao: number[][],
  nguong = 0.15
): number[][] {
  if (diem_bao.length <= 3) return diem_bao;
  const kq: number[][] = [diem_bao[0]];
  const nguong_sq = nguong * nguong;
  for (let i = 1; i < diem_bao.length; i++) {
    const prev = kq[kq.length - 1];
    const curr = diem_bao[i];
    const dx = curr[0] - prev[0];
    const dy = curr[1] - prev[1];
    if (dx * dx + dy * dy >= nguong_sq) {
      kq.push(curr);
    }
  }
  while (kq.length > 3) {
    const first = kq[0];
    const last = kq[kq.length - 1];
    const dx = first[0] - last[0];
    const dy = first[1] - last[1];
    if (dx * dx + dy * dy < nguong_sq) kq.pop();
    else break;
  }
  return kq;
}

/**
 * Chuyen mang diem bao (polygon) tu perfect-freehand thanh the path SVG duong cong quadratic muot ma.
 */
function diem_bao_sang_svg_path_d(diem_bao: number[][], thap_phan = 1): string {
  const diem_sach = loai_diem_trung_lap_duong_bao(diem_bao, 0.15);
  const len = diem_sach.length;
  if (len < 3) return '';

  const p0 = diem_sach[0];
  const p1 = diem_sach[1];
  const mid_start_x = (p0[0] + p1[0]) * 0.5;
  const mid_start_y = (p0[1] + p1[1]) * 0.5;

  const phan: string[] = [
    `M${lam_tron(mid_start_x, thap_phan)} ${lam_tron(mid_start_y, thap_phan)}`,
  ];

  for (let i = 1; i <= len; i++) {
    const a = diem_sach[i % len];
    const b = diem_sach[(i + 1) % len];
    const mx = (a[0] + b[0]) * 0.5;
    const my = (a[1] + b[1]) * 0.5;
    phan.push(
      `Q${lam_tron(a[0], thap_phan)} ${lam_tron(a[1], thap_phan)} ${lam_tron(
        mx,
        thap_phan
      )} ${lam_tron(my, thap_phan)}`
    );
  }

  phan.push('Z');
  return phan.join('');
}

function tao_path_cham_tron(p: DiemXuongSong, he_so_do_day: number): string {
  const r = Math.max(0.7, p.ban_kinh * he_so_do_day);
  const cx = lam_tron(p.x, 1);
  const cy = lam_tron(p.y, 1);
  const rs = lam_tron(r, 1);
  return `M ${lam_tron(p.x - r, 1)} ${cy} A ${rs} ${rs} 0 1 0 ${lam_tron(
    p.x + r,
    1
  )} ${cy} A ${rs} ${rs} 0 1 0 ${lam_tron(p.x - r, 1)} ${cy} Z`;
}

/**
 * Buoc 1 -> 4a: Phan tich mat na nhi phan thanh DuLieuXuongSongCache (de tai su dung khi keo slider live).
 */
export function trich_xuat_du_lieu_xuong_song(
  mat_na_goc: Uint8Array,
  rong_goc: number,
  cao_goc: number,
  khu_nhieu_nhanh_px = 4,
  do_phan_giai_toi_da = 520
): DuLieuXuongSongCache {
  const max_dim = Math.max(rong_goc, cao_goc);
  const ty_le = max_dim > do_phan_giai_toi_da ? do_phan_giai_toi_da / max_dim : 1;
  const rong = Math.max(4, Math.round(rong_goc * ty_le));
  const cao = Math.max(4, Math.round(cao_goc * ty_le));
  const ty_le_nguoc = rong_goc / rong;

  let mat_na_xu_ly: Uint8Array;
  if (ty_le >= 0.999) {
    mat_na_xu_ly = mat_na_goc;
  } else {
    mat_na_xu_ly = new Uint8Array(rong * cao);
    for (let y = 0; y < cao; y++) {
      const sy = Math.min(cao_goc - 1, Math.floor(y * ty_le_nguoc));
      const row_dst = y * rong;
      const row_src = sy * rong_goc;
      for (let x = 0; x < rong; x++) {
        const sx = Math.min(rong_goc - 1, Math.floor(x * ty_le_nguoc));
        mat_na_xu_ly[row_dst + x] = mat_na_goc[row_src + sx];
      }
    }
  }

  const edt = tinh_bien_doi_khoang_cach(mat_na_xu_ly, rong, cao);
  const xuong_song = lam_manh_zhang_suen(mat_na_xu_ly, rong, cao);
  const { cac_chuoi, cac_cham_tron } = nhom_chuoi_xuong_song(
    xuong_song,
    edt,
    rong,
    cao,
    ty_le_nguoc,
    khu_nhieu_nhanh_px
  );

  const tat_ca_r: number[] = [];
  for (const ch of cac_chuoi) {
    for (const p of ch.diem) tat_ca_r.push(p.ban_kinh);
  }
  for (const dot of cac_cham_tron) tat_ca_r.push(dot.ban_kinh);
  tat_ca_r.sort((a, b) => a - b);

  const ban_kinh_max = tat_ca_r.length > 0 ? tat_ca_r[tat_ca_r.length - 1] : 2;
  const ban_kinh_trung_vi =
    tat_ca_r.length > 0 ? tat_ca_r[Math.floor(tat_ca_r.length * 0.5)] : 1.5;

  return {
    chieu_rong_xu_ly: rong,
    chieu_cao_xu_ly: cao,
    ty_le_nguoc,
    cac_chuoi,
    cac_cham_tron,
    ban_kinh_max: Math.max(0.8, ban_kinh_max),
    ban_kinh_trung_vi: Math.max(0.6, ban_kinh_trung_vi),
  };
}

/**
 * Buoc 4b -> 5: Bien 1 chuoi xuong song (kem ban kinh) thanh path Power Stroke thanh-dam bang perfect-freehand.
 */
export function tao_path_power_stroke(
  chuoi: ChuoiNetXuongSong,
  cau_hinh: CauHinhPowerStroke,
  ban_kinh_chuan: number
): string {
  const so_luot_lap = Math.max(1, Math.min(4, Math.round(cau_hinh.do_muot_net * 0.9)));
  const da_muot = lam_muot_toa_do_va_ban_kinh(chuoi.diem, chuoi.khep_kin, so_luot_lap);
  const da_gian_luoc = lam_muot_rdp(da_muot, Math.max(0.2, cau_hinh.do_muot_net * 0.75));
  if (da_gian_luoc.length < 2) return '';

  // Chuan hoa ap luc (pressure 0..1) tu ban kinh thuc te (Distance Transform)
  const dau_vao: [number, number, number][] = da_gian_luoc.map((p) => {
    const ap_luc = Math.max(0.08, Math.min(1.0, p.ban_kinh / Math.max(0.6, ban_kinh_chuan)));
    return [p.x, p.y, ap_luc];
  });

  // Neu la vong kin, noi lai diem dau de net khep kin tron deu, tranh dut khuc
  if (chuoi.khep_kin && dau_vao.length >= 3) {
    const p_dau = dau_vao[0];
    dau_vao.push([p_dau[0], p_dau[1], p_dau[2]]);
  }

  // Size = duong kinh co so cua but (2 * ban_kinh_chuan * he_so_do_day)
  const co_but = Math.max(1.2, ban_kinh_chuan * 2 * cau_hinh.he_so_do_day);
  const taper_dau = chuoi.khep_kin ? 0 : Math.max(0, cau_hinh.do_vuot_nhon_dau);
  const taper_cuoi = chuoi.khep_kin ? 0 : Math.max(0, cau_hinh.do_vuot_nhon_cuoi);

  const smoothing_pf = Math.max(0.1, Math.min(0.95, 0.35 + cau_hinh.do_muot_net * 0.1));
  const streamline_pf = Math.max(0.1, Math.min(0.85, 0.2 + cau_hinh.do_muot_net * 0.08));

  const diem_bao = getStroke(dau_vao, {
    size: co_but,
    thinning: Math.max(-0.5, Math.min(0.95, cau_hinh.bu_net_toi_thieu)),
    smoothing: smoothing_pf,
    streamline: streamline_pf,
    simulatePressure: false,
    last: true,
    start: {
      taper: taper_dau,
      cap: true,
    },
    end: {
      taper: taper_cuoi,
      cap: true,
    },
  });

  // Gian luoc duong bao dau ra bang RDP theo do_muot_net de tao duong cong quadratic muot & cuc nhe
  const diem_bao_sach = loai_diem_trung_lap_duong_bao(diem_bao, 0.15);
  const epsilon_bao = Math.max(0.35, cau_hinh.do_muot_net * 0.6);
  const diem_bao_gon =
    diem_bao_sach.length > 10
      ? lam_muot_rdp(
          diem_bao_sach.map((pt) => ({ x: pt[0], y: pt[1], ban_kinh: 1 })),
          epsilon_bao
        ).map((p) => [p.x, p.y])
      : diem_bao_sach;

  return diem_bao_sang_svg_path_d(diem_bao_gon, 1);
}

/**
 * Ham chinh tao mang the <path> SVG tu DuLieuXuongSongCache (sieu nhanh, dung cho Live Preview).
 */
export function tao_cac_path_tu_cache_xuong_song(
  cache: DuLieuXuongSongCache,
  cau_hinh: CauHinhPowerStroke
): { d: string; evenOdd: boolean }[] {
  // Su dung moc ban kinh 85% max (hoac 1.8x trung vi) de bao toan net dam thuc te ma khong bi phong qua tay
  const ban_kinh_chuan = Math.max(
    1.0,
    Math.min(cache.ban_kinh_max, cache.ban_kinh_trung_vi * 1.85)
  );
  const paths: { d: string; evenOdd: boolean }[] = [];

  for (let i = 0; i < cache.cac_chuoi.length; i++) {
    const d = tao_path_power_stroke(cache.cac_chuoi[i], cau_hinh, ban_kinh_chuan);
    if (d) paths.push({ d, evenOdd: false });
  }

  for (let i = 0; i < cache.cac_cham_tron.length; i++) {
    const d = tao_path_cham_tron(cache.cac_cham_tron[i], cau_hinh.he_so_do_day);
    if (d) paths.push({ d, evenOdd: false });
  }

  return paths;
}
