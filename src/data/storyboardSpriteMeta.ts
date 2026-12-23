import { CustomAssetCategory } from "../types/storyboard";

export interface StoryboardSpriteMetaEntry {
  name: string;
  group: string;
  groupKey: string;
  category: CustomAssetCategory;
  aspect: number;
  viewBox: string;
  tags: string[];
}

/**
 * Generated from public/thu_vien_svg_storyboard.html (single source of truth).
 */
export const STORYBOARD_SPRITE_META: Record<string, StoryboardSpriteMetaEntry> = {
  "khung_thoai_thuong": {
    "name": "Khung thoại thường",
    "group": "Khung thoại",
    "groupKey": "khung",
    "category": "prop",
    "aspect": 1.4286,
    "viewBox": "0 0 200 140",
    "tags": [
      "khung",
      "thoai",
      "thuong",
      "oval",
      "bong",
      "bong",
      "hoi",
      "thoai"
    ]
  },
  "khung_thoai_chu_nhat": {
    "name": "Khung thoại chữ nhật",
    "group": "Khung thoại",
    "groupKey": "khung",
    "category": "prop",
    "aspect": 1.5385,
    "viewBox": "0 0 200 130",
    "tags": [
      "khung",
      "thoai",
      "chu",
      "nhat",
      "bo",
      "goc",
      "hop",
      "thoai"
    ]
  },
  "khung_thoai_dan_chuyen": {
    "name": "Khung dẫn chuyện",
    "group": "Khung thoại",
    "groupKey": "khung",
    "category": "prop",
    "aspect": 1.8333,
    "viewBox": "0 0 220 120",
    "tags": [
      "khung",
      "dan",
      "chuyen",
      "caption",
      "narration",
      "chu",
      "nhat"
    ]
  },
  "khung_thoai_suy_nghi": {
    "name": "Khung suy nghĩ (mây)",
    "group": "Khung thoại",
    "groupKey": "khung",
    "category": "prop",
    "aspect": 1.3333,
    "viewBox": "0 0 200 150",
    "tags": [
      "khung",
      "thoai",
      "suy",
      "nghi",
      "may",
      "cloud",
      "thought"
    ]
  },
  "khung_thoai_het": {
    "name": "Khung thoại hét (gai nhọn)",
    "group": "Khung thoại",
    "groupKey": "khung",
    "category": "prop",
    "aspect": 1.2941,
    "viewBox": "0 0 220 170",
    "tags": [
      "khung",
      "thoai",
      "het",
      "gai",
      "nhon",
      "shout",
      "scream",
      "la",
      "het"
    ]
  },
  "khung_thoai_het_vuong": {
    "name": "Khung hét chữ nhật",
    "group": "Khung thoại",
    "groupKey": "khung",
    "category": "prop",
    "aspect": 1.4667,
    "viewBox": "0 0 220 150",
    "tags": [
      "khung",
      "thoai",
      "het",
      "vuong",
      "chu",
      "nhat",
      "action",
      "burst"
    ]
  },
  "khung_thoai_thi_tham": {
    "name": "Khung thoại thì thầm",
    "group": "Khung thoại",
    "groupKey": "khung",
    "category": "prop",
    "aspect": 1.4286,
    "viewBox": "0 0 200 140",
    "tags": [
      "khung",
      "thoai",
      "thi",
      "tham",
      "net",
      "dut",
      "whisper",
      "noi",
      "nho"
    ]
  },
  "khung_thoai_dien_tu": {
    "name": "Khung thiết bị điện tử",
    "group": "Khung thoại",
    "groupKey": "khung",
    "category": "prop",
    "aspect": 1.4667,
    "viewBox": "0 0 220 150",
    "tags": [
      "khung",
      "thoai",
      "dien",
      "tu",
      "tia",
      "set",
      "dien",
      "thoai",
      "radio",
      "loa"
    ]
  },
  "khung_tranh_co_ban": {
    "name": "Khung tranh cơ bản",
    "group": "Khung thoại",
    "groupKey": "khung",
    "category": "prop",
    "aspect": 1.5,
    "viewBox": "0 0 240 160",
    "tags": [
      "khung",
      "tranh",
      "co",
      "ban",
      "panel",
      "border"
    ]
  },
  "khung_tranh_cheo": {
    "name": "Khung tranh chéo (động)",
    "group": "Khung thoại",
    "groupKey": "khung",
    "category": "prop",
    "aspect": 1.5,
    "viewBox": "0 0 240 160",
    "tags": [
      "khung",
      "tranh",
      "cheo",
      "dong",
      "action",
      "panel",
      "nghieng"
    ]
  },
  "khung_duoi_thuong_thang": {
    "name": "Đuôi thoại thường",
    "group": "Khung thoại",
    "groupKey": "khung",
    "category": "prop",
    "aspect": 1,
    "viewBox": "0 0 100 100",
    "tags": [
      "khung",
      "duoi",
      "thoai",
      "tail",
      "thuong",
      "thang"
    ]
  },
  "khung_duoi_thuong_cong": {
    "name": "Đuôi thoại cong (S)",
    "group": "Khung thoại",
    "groupKey": "khung",
    "category": "prop",
    "aspect": 1,
    "viewBox": "0 0 100 100",
    "tags": [
      "khung",
      "duoi",
      "thoai",
      "tail",
      "cong",
      "uon",
      "luon"
    ]
  },
  "khung_duoi_suy_nghi": {
    "name": "Đuôi suy nghĩ (chấm)",
    "group": "Khung thoại",
    "groupKey": "khung",
    "category": "prop",
    "aspect": 1,
    "viewBox": "0 0 100 100",
    "tags": [
      "khung",
      "duoi",
      "suy",
      "nghi",
      "tail",
      "may",
      "cham",
      "tron"
    ]
  },
  "khung_duoi_thi_tham": {
    "name": "Đuôi thì thầm (nét đứt)",
    "group": "Khung thoại",
    "groupKey": "khung",
    "category": "prop",
    "aspect": 1,
    "viewBox": "0 0 100 100",
    "tags": [
      "khung",
      "duoi",
      "thi",
      "tham",
      "tail",
      "net",
      "dut"
    ]
  },
  "khung_duoi_dien_tu": {
    "name": "Đuôi tia sét (điện tử)",
    "group": "Khung thoại",
    "groupKey": "khung",
    "category": "prop",
    "aspect": 1,
    "viewBox": "0 0 100 100",
    "tags": [
      "khung",
      "duoi",
      "dien",
      "tu",
      "tail",
      "tia",
      "set",
      "zic",
      "zac"
    ]
  },
  "cam_xuc_giot_mo_hoi": {
    "name": "Giọt mồ hôi",
    "group": "Cảm xúc",
    "groupKey": "cam_xuc",
    "category": "prop",
    "aspect": 1,
    "viewBox": "0 0 160 160",
    "tags": [
      "cam",
      "xuc",
      "giot",
      "mo",
      "hoi",
      "lo",
      "lang",
      "boi",
      "roi",
      "sweat"
    ]
  },
  "cam_xuc_gan_xanh": {
    "name": "Ngã tư gân xanh",
    "group": "Cảm xúc",
    "groupKey": "cam_xuc",
    "category": "prop",
    "aspect": 1,
    "viewBox": "0 0 160 160",
    "tags": [
      "cam",
      "xuc",
      "gan",
      "xanh",
      "tuc",
      "gian",
      "angry",
      "vein"
    ]
  },
  "cam_xuc_cham_hoi": {
    "name": "Dấu chấm hỏi",
    "group": "Cảm xúc",
    "groupKey": "cam_xuc",
    "category": "prop",
    "aspect": 1,
    "viewBox": "0 0 160 160",
    "tags": [
      "cam",
      "xuc",
      "cham",
      "hoi",
      "thac",
      "mac",
      "ngo",
      "ngang",
      "question"
    ]
  },
  "cam_xuc_cham_than": {
    "name": "Dấu chấm than",
    "group": "Cảm xúc",
    "groupKey": "cam_xuc",
    "category": "prop",
    "aspect": 1,
    "viewBox": "0 0 160 160",
    "tags": [
      "cam",
      "xuc",
      "cham",
      "than",
      "bat",
      "ngo",
      "soc",
      "exclamation"
    ]
  },
  "cam_xuc_bong_den": {
    "name": "Bóng đèn ý tưởng",
    "group": "Cảm xúc",
    "groupKey": "cam_xuc",
    "category": "prop",
    "aspect": 1,
    "viewBox": "0 0 160 160",
    "tags": [
      "cam",
      "xuc",
      "bong",
      "den",
      "y",
      "tuong",
      "sang",
      "kien",
      "idea"
    ]
  },
  "cam_xuc_soc_u_am": {
    "name": "Sọc dọc u ám",
    "group": "Cảm xúc",
    "groupKey": "cam_xuc",
    "category": "prop",
    "aspect": 1.25,
    "viewBox": "0 0 200 160",
    "tags": [
      "cam",
      "xuc",
      "soc",
      "doc",
      "u",
      "am",
      "buon",
      "nan",
      "gloom",
      "depression"
    ]
  },
  "cam_xuc_tim_dap": {
    "name": "Trái tim rung động",
    "group": "Cảm xúc",
    "groupKey": "cam_xuc",
    "category": "prop",
    "aspect": 1,
    "viewBox": "0 0 160 160",
    "tags": [
      "cam",
      "xuc",
      "trai",
      "tim",
      "rung",
      "dong",
      "thich",
      "love",
      "heart"
    ]
  },
  "hieu_ung_duong_toc_do_tam": {
    "name": "Đường tốc độ hướng tâm",
    "group": "Hiệu ứng",
    "groupKey": "hieu_ung",
    "category": "prop",
    "aspect": 1.5,
    "viewBox": "0 0 240 160",
    "tags": [
      "hieu",
      "ung",
      "cam",
      "xuc",
      "duong",
      "toc",
      "do",
      "huong",
      "tam",
      "focus",
      "lines"
    ]
  },
  "hieu_ung_duong_toc_do_ngang": {
    "name": "Đường tốc độ song song",
    "group": "Hiệu ứng",
    "groupKey": "hieu_ung",
    "category": "prop",
    "aspect": 1.7143,
    "viewBox": "0 0 240 140",
    "tags": [
      "hieu",
      "ung",
      "cam",
      "xuc",
      "duong",
      "toc",
      "do",
      "song",
      "song",
      "ngang",
      "speed",
      "lines"
    ]
  },
  "hieu_ung_hoa_lap_lanh": {
    "name": "Nền hoa lấp lánh",
    "group": "Hiệu ứng",
    "groupKey": "hieu_ung",
    "category": "prop",
    "aspect": 1.2222,
    "viewBox": "0 0 220 180",
    "tags": [
      "hieu",
      "ung",
      "nen",
      "hoa",
      "lap",
      "lanh",
      "shoujo",
      "sparkle",
      "lang",
      "man"
    ]
  },
  "hieu_ung_khoi_bui": {
    "name": "Khói bụi cuộn",
    "group": "Hiệu ứng",
    "groupKey": "hieu_ung",
    "category": "prop",
    "aspect": 1.4286,
    "viewBox": "0 0 200 140",
    "tags": [
      "hieu",
      "ung",
      "khoi",
      "bui",
      "smoke",
      "dust",
      "chay"
    ]
  },
  "hieu_ung_vu_no": {
    "name": "Vụ nổ",
    "group": "Hiệu ứng",
    "groupKey": "hieu_ung",
    "category": "prop",
    "aspect": 1.2222,
    "viewBox": "0 0 220 180",
    "tags": [
      "hieu",
      "ung",
      "vu",
      "no",
      "explosion",
      "boom",
      "va",
      "cham"
    ]
  },
  "hieu_ung_vet_nut": {
    "name": "Vết nứt va đập",
    "group": "Hiệu ứng",
    "groupKey": "hieu_ung",
    "category": "prop",
    "aspect": 1,
    "viewBox": "0 0 180 180",
    "tags": [
      "hieu",
      "ung",
      "vet",
      "nut",
      "vo",
      "kinh",
      "crack",
      "impact"
    ]
  },
  "hieu_ung_chop_sang": {
    "name": "Tia lóe va chạm",
    "group": "Hiệu ứng",
    "groupKey": "hieu_ung",
    "category": "prop",
    "aspect": 1.25,
    "viewBox": "0 0 200 160",
    "tags": [
      "hieu",
      "ung",
      "tia",
      "loe",
      "chop",
      "sang",
      "flash",
      "hit",
      "impact"
    ]
  },
  "ngoai_canh_nha_pho": {
    "name": "Mặt tiền nhà phố",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 1,
    "viewBox": "0 0 220 220",
    "tags": [
      "ngoai",
      "canh",
      "kien",
      "truc",
      "nha",
      "pho",
      "mat",
      "tien",
      "nha",
      "ong",
      "ban",
      "cong"
    ]
  },
  "ngoai_canh_nha_mai_ngoi": {
    "name": "Nhà mái ngói",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 1.2,
    "viewBox": "0 0 240 200",
    "tags": [
      "ngoai",
      "canh",
      "nha",
      "mai",
      "ngoi",
      "cap",
      "4",
      "truyen",
      "thong",
      "viet",
      "nam",
      "lang",
      "que"
    ]
  },
  "ngoai_canh_chung_cu": {
    "name": "Chung cư cao tầng",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 0.9167,
    "viewBox": "0 0 220 240",
    "tags": [
      "ngoai",
      "canh",
      "chung",
      "cu",
      "toa",
      "nha",
      "cao",
      "tang",
      "thanh",
      "pho",
      "apartment"
    ]
  },
  "ngoai_canh_cot_den": {
    "name": "Cột đèn đường",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 0.5833,
    "viewBox": "0 0 140 240",
    "tags": [
      "ngoai",
      "canh",
      "cot",
      "den",
      "duong",
      "pho",
      "chieu",
      "sang",
      "street",
      "lamp"
    ]
  },
  "ngoai_canh_bien_bao": {
    "name": "Biển báo chỉ dẫn",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 0.7273,
    "viewBox": "0 0 160 220",
    "tags": [
      "ngoai",
      "canh",
      "bien",
      "bao",
      "giao",
      "thong",
      "duong",
      "pho",
      "sign"
    ]
  },
  "ngoai_canh_ghe_da": {
    "name": "Ghế đá công viên",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 1.4667,
    "viewBox": "0 0 220 150",
    "tags": [
      "ngoai",
      "canh",
      "ghe",
      "da",
      "cong",
      "vien",
      "ghe",
      "ngoai",
      "troi",
      "bench"
    ]
  },
  "ngoai_canh_hang_rao": {
    "name": "Hàng rào",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 1.8462,
    "viewBox": "0 0 240 130",
    "tags": [
      "ngoai",
      "canh",
      "hang",
      "rao",
      "go",
      "sat",
      "san",
      "vuon",
      "fence"
    ]
  },
  "ngoai_canh_bac_thang": {
    "name": "Bậc thang",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 1.2941,
    "viewBox": "0 0 220 170",
    "tags": [
      "ngoai",
      "canh",
      "bac",
      "thang",
      "cau",
      "thang",
      "stairs",
      "tay",
      "vin"
    ]
  },
  "ngoai_canh_via_he": {
    "name": "Vỉa hè & lề đường",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 2,
    "viewBox": "0 0 240 120",
    "tags": [
      "ngoai",
      "canh",
      "via",
      "he",
      "le",
      "duong",
      "mat",
      "duong",
      "sidewalk"
    ]
  },
  "ngoai_canh_cua_hang": {
    "name": "Cửa hàng mái bạt",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 1.15,
    "viewBox": "0 0 230 200",
    "tags": [
      "ngoai",
      "canh",
      "cua",
      "hang",
      "tiem",
      "quan",
      "cafe",
      "shop",
      "mai",
      "hieu"
    ]
  },
  "noi_that_ban_lam_viec": {
    "name": "Bàn làm việc",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 1.4667,
    "viewBox": "0 0 220 150",
    "tags": [
      "noi",
      "that",
      "do",
      "vat",
      "ban",
      "lam",
      "viec",
      "ban",
      "hoc",
      "desk"
    ]
  },
  "noi_that_ghe_tua": {
    "name": "Ghế tựa",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 0.7895,
    "viewBox": "0 0 150 190",
    "tags": [
      "noi",
      "that",
      "ghe",
      "tua",
      "ghe",
      "go",
      "hoc",
      "tap",
      "chair"
    ]
  },
  "noi_that_giuong": {
    "name": "Giường ngủ",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 1.5,
    "viewBox": "0 0 240 160",
    "tags": [
      "noi",
      "that",
      "giuong",
      "ngu",
      "phong",
      "ngu",
      "bed",
      "goi",
      "chan"
    ]
  },
  "noi_that_sofa": {
    "name": "Ghế sofa",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 1.6,
    "viewBox": "0 0 240 150",
    "tags": [
      "noi",
      "that",
      "ghe",
      "sofa",
      "phong",
      "khach",
      "couch"
    ]
  },
  "noi_that_ke_sach": {
    "name": "Kệ sách",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 0.8182,
    "viewBox": "0 0 180 220",
    "tags": [
      "noi",
      "that",
      "ke",
      "sach",
      "tu",
      "sach",
      "bookshelf"
    ]
  },
  "noi_that_cua_so_rem": {
    "name": "Cửa sổ có rèm",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 1.1579,
    "viewBox": "0 0 220 190",
    "tags": [
      "noi",
      "that",
      "cua",
      "so",
      "rem",
      "cua",
      "window",
      "curtain"
    ]
  },
  "noi_that_bang_den": {
    "name": "Bảng đen lớp học",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 1.5,
    "viewBox": "0 0 240 160",
    "tags": [
      "noi",
      "that",
      "bang",
      "den",
      "lop",
      "hoc",
      "truong",
      "hoc",
      "chalkboard"
    ]
  },
  "noi_that_ly_ca_phe": {
    "name": "Ly cà phê",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 1,
    "viewBox": "0 0 160 160",
    "tags": [
      "noi",
      "that",
      "do",
      "vat",
      "ly",
      "ca",
      "phe",
      "coc",
      "tra",
      "coffee",
      "cup"
    ]
  },
  "noi_that_dien_thoai": {
    "name": "Điện thoại",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 0.65,
    "viewBox": "0 0 130 200",
    "tags": [
      "noi",
      "that",
      "do",
      "vat",
      "dien",
      "thoai",
      "smartphone",
      "mobile",
      "phone"
    ]
  },
  "noi_that_chong_sach": {
    "name": "Chồng sách",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 1.3333,
    "viewBox": "0 0 200 150",
    "tags": [
      "noi",
      "that",
      "do",
      "vat",
      "chong",
      "sach",
      "vo",
      "tai",
      "lieu",
      "books"
    ]
  },
  "thien_nhien_cay_co_thu": {
    "name": "Cây cổ thụ",
    "group": "Thiên nhiên",
    "groupKey": "thien_nhien",
    "category": "prop",
    "aspect": 0.9167,
    "viewBox": "0 0 220 240",
    "tags": [
      "thien",
      "nhien",
      "cay",
      "co",
      "thu",
      "bong",
      "mat",
      "tree"
    ]
  },
  "thien_nhien_bui_co": {
    "name": "Bụi cỏ",
    "group": "Thiên nhiên",
    "groupKey": "thien_nhien",
    "category": "prop",
    "aspect": 1.6667,
    "viewBox": "0 0 200 120",
    "tags": [
      "thien",
      "nhien",
      "bui",
      "co",
      "cay",
      "bui",
      "bush",
      "grass"
    ]
  },
  "thien_nhien_hoa_la_roi": {
    "name": "Hoa lá rơi",
    "group": "Thiên nhiên",
    "groupKey": "thien_nhien",
    "category": "prop",
    "aspect": 1.375,
    "viewBox": "0 0 220 160",
    "tags": [
      "thien",
      "nhien",
      "hoa",
      "la",
      "roi",
      "mua",
      "thu",
      "gio",
      "petals",
      "leaves"
    ]
  },
  "thien_nhien_may_ngay": {
    "name": "Mây ban ngày",
    "group": "Thiên nhiên",
    "groupKey": "thien_nhien",
    "category": "prop",
    "aspect": 1.6923,
    "viewBox": "0 0 220 130",
    "tags": [
      "thien",
      "nhien",
      "thoi",
      "tiet",
      "may",
      "trang",
      "ban",
      "ngay",
      "cloud"
    ]
  },
  "thien_nhien_may_den": {
    "name": "Mây đen giông bão",
    "group": "Thiên nhiên",
    "groupKey": "thien_nhien",
    "category": "prop",
    "aspect": 1.5714,
    "viewBox": "0 0 220 140",
    "tags": [
      "thien",
      "nhien",
      "thoi",
      "tiet",
      "may",
      "den",
      "bao",
      "am",
      "u",
      "storm",
      "cloud"
    ]
  },
  "thien_nhien_mua_xoi_xa": {
    "name": "Mưa xối xả",
    "group": "Thiên nhiên",
    "groupKey": "thien_nhien",
    "category": "prop",
    "aspect": 1.2222,
    "viewBox": "0 0 220 180",
    "tags": [
      "thien",
      "nhien",
      "thoi",
      "tiet",
      "mua",
      "xoi",
      "xa",
      "rain",
      "storm"
    ]
  },
  "thien_nhien_tia_chop": {
    "name": "Tia chớp",
    "group": "Thiên nhiên",
    "groupKey": "thien_nhien",
    "category": "prop",
    "aspect": 0.8,
    "viewBox": "0 0 160 200",
    "tags": [
      "thien",
      "nhien",
      "thoi",
      "tiet",
      "tia",
      "chop",
      "sam",
      "set",
      "lightning"
    ]
  },
  "thien_nhien_mat_trang": {
    "name": "Mặt trăng & sao",
    "group": "Thiên nhiên",
    "groupKey": "thien_nhien",
    "category": "prop",
    "aspect": 1,
    "viewBox": "0 0 160 160",
    "tags": [
      "thien",
      "nhien",
      "thoi",
      "tiet",
      "mat",
      "trang",
      "ban",
      "dem",
      "moon",
      "sao"
    ]
  },
  "thien_nhien_mat_troi": {
    "name": "Mặt trời",
    "group": "Thiên nhiên",
    "groupKey": "thien_nhien",
    "category": "prop",
    "aspect": 1,
    "viewBox": "0 0 180 180",
    "tags": [
      "thien",
      "nhien",
      "thoi",
      "tiet",
      "mat",
      "troi",
      "nang",
      "sun"
    ]
  },
  "ho_tro_luoi_1_diem_tu": {
    "name": "Lưới 1 điểm tụ",
    "group": "Phối cảnh & Ánh sáng",
    "groupKey": "ho_tro",
    "category": "background",
    "aspect": 1.5,
    "viewBox": "0 0 240 160",
    "tags": [
      "ho",
      "tro",
      "luoi",
      "phoi",
      "canh",
      "1",
      "diem",
      "tu",
      "perspective",
      "grid"
    ]
  },
  "ho_tro_luoi_2_diem_tu": {
    "name": "Lưới 2 điểm tụ",
    "group": "Phối cảnh & Ánh sáng",
    "groupKey": "ho_tro",
    "category": "background",
    "aspect": 1.5,
    "viewBox": "0 0 240 160",
    "tags": [
      "ho",
      "tro",
      "luoi",
      "phoi",
      "canh",
      "2",
      "diem",
      "tu",
      "perspective",
      "grid"
    ]
  },
  "ho_tro_anh_sang_non": {
    "name": "Ánh sáng hình nón",
    "group": "Phối cảnh & Ánh sáng",
    "groupKey": "ho_tro",
    "category": "background",
    "aspect": 1.2222,
    "viewBox": "0 0 220 180",
    "tags": [
      "ho",
      "tro",
      "anh",
      "sang",
      "hinh",
      "non",
      "den",
      "chieu",
      "san",
      "khau",
      "spotlight"
    ]
  },
  "ho_tro_nang_xuyen_rem": {
    "name": "Nắng xuyên rèm",
    "group": "Phối cảnh & Ánh sáng",
    "groupKey": "ho_tro",
    "category": "background",
    "aspect": 1.5,
    "viewBox": "0 0 240 160",
    "tags": [
      "ho",
      "tro",
      "anh",
      "sang",
      "nang",
      "xuyen",
      "rem",
      "cua",
      "so",
      "tia",
      "nang",
      "sunbeam"
    ]
  },
  "ho_tro_duong_chan_troi": {
    "name": "Lưới 1/3 & Chân trời",
    "group": "Phối cảnh & Ánh sáng",
    "groupKey": "ho_tro",
    "category": "background",
    "aspect": 1.5,
    "viewBox": "0 0 240 160",
    "tags": [
      "ho",
      "tro",
      "duong",
      "chan",
      "troi",
      "bo",
      "cuc",
      "1",
      "3",
      "rule",
      "of",
      "thirds",
      "grid"
    ]
  },
  "khung_thoai_doi": {
    "name": "Khung thoại đôi nối liền",
    "group": "Khung thoại",
    "groupKey": "khung",
    "category": "prop",
    "aspect": 1.5,
    "viewBox": "0 0 240 160",
    "tags": [
      "khung",
      "thoai",
      "doi",
      "hai",
      "bong",
      "bong",
      "noi",
      "lien",
      "hoi",
      "thoai"
    ]
  },
  "khung_thoai_tin_nhan": {
    "name": "Khung tin nhắn (Chat)",
    "group": "Khung thoại",
    "groupKey": "khung",
    "category": "prop",
    "aspect": 1.4667,
    "viewBox": "0 0 220 150",
    "tags": [
      "khung",
      "thoai",
      "tin",
      "nhan",
      "sms",
      "chat",
      "dien",
      "thoai",
      "app"
    ]
  },
  "cam_xuc_ngu_zzz": {
    "name": "Ký hiệu ngủ (Zzz)",
    "group": "Cảm xúc",
    "groupKey": "cam_xuc",
    "category": "prop",
    "aspect": 1.125,
    "viewBox": "0 0 180 160",
    "tags": [
      "cam",
      "xuc",
      "ngu",
      "buon",
      "ngu",
      "zzz",
      "sleep",
      "ngo"
    ]
  },
  "cam_xuc_not_nhac": {
    "name": "Nốt nhạc vui vẻ",
    "group": "Cảm xúc",
    "groupKey": "cam_xuc",
    "category": "prop",
    "aspect": 1.125,
    "viewBox": "0 0 180 160",
    "tags": [
      "cam",
      "xuc",
      "not",
      "nhac",
      "vui",
      "ve",
      "hat",
      "am",
      "nhac",
      "music"
    ]
  },
  "cam_xuc_im_lang": {
    "name": "Im lặng (3 chấm)",
    "group": "Cảm xúc",
    "groupKey": "cam_xuc",
    "category": "prop",
    "aspect": 1.3846,
    "viewBox": "0 0 180 130",
    "tags": [
      "cam",
      "xuc",
      "im",
      "lang",
      "ba",
      "cham",
      "ngung",
      "nghi",
      "boi",
      "roi",
      "silence"
    ]
  },
  "hieu_ung_vong_cung_chuyen_dong": {
    "name": "Vòng cung chuyển động",
    "group": "Hiệu ứng",
    "groupKey": "hieu_ung",
    "category": "prop",
    "aspect": 1.4667,
    "viewBox": "0 0 220 150",
    "tags": [
      "hieu",
      "ung",
      "vong",
      "cung",
      "chuyen",
      "dong",
      "swing",
      "arc",
      "danh",
      "vay",
      "nem"
    ]
  },
  "hieu_ung_song_am": {
    "name": "Sóng âm & Tiếng vang",
    "group": "Hiệu ứng",
    "groupKey": "hieu_ung",
    "category": "prop",
    "aspect": 1.25,
    "viewBox": "0 0 200 160",
    "tags": [
      "hieu",
      "ung",
      "song",
      "am",
      "tieng",
      "vang",
      "het",
      "loa",
      "rung",
      "sound",
      "wave"
    ]
  },
  "ngoai_canh_cot_dien_day": {
    "name": "Cột điện & Dây điện",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 0.9167,
    "viewBox": "0 0 220 240",
    "tags": [
      "ngoai",
      "canh",
      "cot",
      "dien",
      "day",
      "dien",
      "duong",
      "pho",
      "viet",
      "nam",
      "manga"
    ]
  },
  "ngoai_canh_den_giao_thong": {
    "name": "Đèn giao thông",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 0.5833,
    "viewBox": "0 0 140 240",
    "tags": [
      "ngoai",
      "canh",
      "den",
      "giao",
      "thong",
      "nga",
      "tu",
      "duong",
      "pho"
    ]
  },
  "ngoai_canh_vach_qua_duong": {
    "name": "Vạch qua đường (phối cảnh)",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 2.1667,
    "viewBox": "0 0 260 120",
    "tags": [
      "ngoai",
      "canh",
      "vach",
      "qua",
      "duong",
      "nga",
      "tu",
      "zebra",
      "crosswalk",
      "phoi",
      "canh"
    ]
  },
  "ngoai_canh_tram_xe_buyt": {
    "name": "Trạm chờ xe buýt",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 1.4118,
    "viewBox": "0 0 240 170",
    "tags": [
      "ngoai",
      "canh",
      "tram",
      "xe",
      "buyt",
      "nha",
      "cho",
      "bus",
      "stop",
      "duong",
      "pho"
    ]
  },
  "ngoai_canh_cong_truong": {
    "name": "Cổng trường & Hàng rào",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 1.5294,
    "viewBox": "0 0 260 170",
    "tags": [
      "ngoai",
      "canh",
      "cong",
      "truong",
      "hoc",
      "duong",
      "hang",
      "rao",
      "sat"
    ]
  },
  "ngoai_canh_may_ban_nuoc": {
    "name": "Máy bán nước tự động",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 0.7143,
    "viewBox": "0 0 150 210",
    "tags": [
      "ngoai",
      "canh",
      "may",
      "ban",
      "nuoc",
      "tu",
      "dong",
      "vending",
      "machine",
      "duong",
      "pho"
    ]
  },
  "ngoai_canh_xe_day_via_he": {
    "name": "Xe đẩy hàng vỉa hè",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 1.1667,
    "viewBox": "0 0 210 180",
    "tags": [
      "ngoai",
      "canh",
      "xe",
      "day",
      "via",
      "he",
      "hang",
      "rong",
      "quan",
      "coc",
      "viet",
      "nam"
    ]
  },
  "ngoai_canh_thung_rac": {
    "name": "Thùng rác công cộng",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 0.8125,
    "viewBox": "0 0 130 160",
    "tags": [
      "ngoai",
      "canh",
      "thung",
      "rac",
      "duong",
      "pho",
      "cong",
      "vien"
    ]
  },
  "ngoai_canh_day_nha_xa": {
    "name": "Dãy nhà xa (Skyline)",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 2.2857,
    "viewBox": "0 0 320 140",
    "tags": [
      "ngoai",
      "canh",
      "day",
      "nha",
      "xa",
      "skyline",
      "thanh",
      "pho",
      "hau",
      "canh"
    ]
  },
  "ngoai_canh_lan_can_ban_cong": {
    "name": "Lan can ban công / Sân thượng",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 2.3333,
    "viewBox": "0 0 280 120",
    "tags": [
      "ngoai",
      "canh",
      "lan",
      "can",
      "ban",
      "cong",
      "san",
      "thuong",
      "cau",
      "vuot"
    ]
  },
  "ngoai_canh_cua_cuon_tuong_gach": {
    "name": "Tường gạch & Cửa cuốn",
    "group": "Ngoại cảnh",
    "groupKey": "ngoai_canh",
    "category": "prop",
    "aspect": 1.5,
    "viewBox": "0 0 240 160",
    "tags": [
      "ngoai",
      "canh",
      "tuong",
      "gach",
      "cua",
      "cuon",
      "hem",
      "mat",
      "tien",
      "nha"
    ]
  },
  "noi_that_cua_go_dong": {
    "name": "Cửa gỗ ra vào (đóng)",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 0.6818,
    "viewBox": "0 0 150 220",
    "tags": [
      "noi",
      "that",
      "cua",
      "go",
      "ra",
      "vao",
      "phong",
      "dong"
    ]
  },
  "noi_that_cua_go_mo": {
    "name": "Cửa gỗ hé mở",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 0.7727,
    "viewBox": "0 0 170 220",
    "tags": [
      "noi",
      "that",
      "cua",
      "go",
      "mo",
      "he",
      "mo",
      "loi",
      "vao",
      "chieu",
      "sau"
    ]
  },
  "noi_that_ban_cafe_tron": {
    "name": "Bàn tròn quán cà phê",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 1.0588,
    "viewBox": "0 0 180 170",
    "tags": [
      "noi",
      "that",
      "ban",
      "tron",
      "ca",
      "phe",
      "quan",
      "cafe",
      "tra",
      "sua"
    ]
  },
  "noi_that_ban_an_dai": {
    "name": "Bàn ăn chữ nhật",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 1.6,
    "viewBox": "0 0 240 150",
    "tags": [
      "noi",
      "that",
      "ban",
      "an",
      "gia",
      "dinh",
      "chu",
      "nhat",
      "phong",
      "an"
    ]
  },
  "noi_that_quay_bar_le_tan": {
    "name": "Quầy pha chế / Lễ tân",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 1.8571,
    "viewBox": "0 0 260 140",
    "tags": [
      "noi",
      "that",
      "quay",
      "bar",
      "le",
      "tan",
      "thu",
      "ngan",
      "cua",
      "hang",
      "quan",
      "cafe"
    ]
  },
  "noi_that_tu_lanh": {
    "name": "Tủ lạnh 2 cánh",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 0.6667,
    "viewBox": "0 0 140 210",
    "tags": [
      "noi",
      "that",
      "tu",
      "lanh",
      "nha",
      "bep",
      "do",
      "gia",
      "dung"
    ]
  },
  "noi_that_tu_quan_ao": {
    "name": "Tủ quần áo 2 cánh",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 0.8571,
    "viewBox": "0 0 180 210",
    "tags": [
      "noi",
      "that",
      "tu",
      "quan",
      "ao",
      "phong",
      "ngu",
      "do",
      "dac"
    ]
  },
  "noi_that_tv_man_hinh": {
    "name": "TV & Kệ tivi",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 1.2941,
    "viewBox": "0 0 220 170",
    "tags": [
      "noi",
      "that",
      "tv",
      "tivi",
      "man",
      "hinh",
      "ke",
      "phong",
      "khach"
    ]
  },
  "noi_that_den_cay_dung": {
    "name": "Đèn cây đứng",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 0.5909,
    "viewBox": "0 0 130 220",
    "tags": [
      "noi",
      "that",
      "den",
      "cay",
      "dung",
      "phong",
      "khach",
      "phong",
      "ngu",
      "anh",
      "sang"
    ]
  },
  "noi_that_chau_cay_trong_nha": {
    "name": "Chậu cây trong nhà",
    "group": "Nội thất",
    "groupKey": "noi_that",
    "category": "prop",
    "aspect": 0.7895,
    "viewBox": "0 0 150 190",
    "tags": [
      "noi",
      "that",
      "chau",
      "cay",
      "trong",
      "nha",
      "trang",
      "tri",
      "phong",
      "khach",
      "van",
      "phong"
    ]
  },
  "phuong_tien_xe_may": {
    "name": "Xe máy / Tay ga (ngang)",
    "group": "Phương tiện",
    "groupKey": "phuong_tien",
    "category": "prop",
    "aspect": 1.5333,
    "viewBox": "0 0 230 150",
    "tags": [
      "phuong",
      "tien",
      "xe",
      "may",
      "tay",
      "ga",
      "scooter",
      "viet",
      "nam",
      "duong",
      "pho"
    ]
  },
  "phuong_tien_o_to_ngang": {
    "name": "Ô tô sedan (nhìn ngang)",
    "group": "Phương tiện",
    "groupKey": "phuong_tien",
    "category": "prop",
    "aspect": 2,
    "viewBox": "0 0 260 130",
    "tags": [
      "phuong",
      "tien",
      "o",
      "to",
      "xe",
      "hoi",
      "sedan",
      "ngang",
      "duong",
      "pho"
    ]
  },
  "phuong_tien_o_to_3_4": {
    "name": "Ô tô góc 3/4 phía trước",
    "group": "Phương tiện",
    "groupKey": "phuong_tien",
    "category": "prop",
    "aspect": 1.6,
    "viewBox": "0 0 240 150",
    "tags": [
      "phuong",
      "tien",
      "o",
      "to",
      "xe",
      "hoi",
      "goc",
      "3",
      "4",
      "phoi",
      "canh"
    ]
  },
  "phuong_tien_xe_buyt": {
    "name": "Xe buýt đô thị",
    "group": "Phương tiện",
    "groupKey": "phuong_tien",
    "category": "prop",
    "aspect": 2,
    "viewBox": "0 0 280 140",
    "tags": [
      "phuong",
      "tien",
      "xe",
      "buyt",
      "bus",
      "giao",
      "thong",
      "cong",
      "cong"
    ]
  },
  "phuong_tien_xe_dap": {
    "name": "Xe đạp học sinh",
    "group": "Phương tiện",
    "groupKey": "phuong_tien",
    "category": "prop",
    "aspect": 1.5714,
    "viewBox": "0 0 220 140",
    "tags": [
      "phuong",
      "tien",
      "xe",
      "dap",
      "hoc",
      "sinh",
      "truong",
      "hoc",
      "duong",
      "pho"
    ]
  },
  "thien_nhien_day_nui_xa": {
    "name": "Dãy núi xếp lớp (hậu cảnh)",
    "group": "Thiên nhiên",
    "groupKey": "thien_nhien",
    "category": "prop",
    "aspect": 2.2857,
    "viewBox": "0 0 320 140",
    "tags": [
      "thien",
      "nhien",
      "day",
      "nui",
      "xa",
      "doi",
      "nui",
      "hau",
      "canh",
      "lop",
      "chieu",
      "sau"
    ]
  },
  "thien_nhien_rang_cay_xa": {
    "name": "Rặng cây đường chân trời",
    "group": "Thiên nhiên",
    "groupKey": "thien_nhien",
    "category": "prop",
    "aspect": 2.6667,
    "viewBox": "0 0 320 120",
    "tags": [
      "thien",
      "nhien",
      "rang",
      "cay",
      "xa",
      "cong",
      "vien",
      "rung",
      "hau",
      "canh"
    ]
  },
  "thien_nhien_mat_nuoc_song": {
    "name": "Mặt nước & Gợn sóng",
    "group": "Thiên nhiên",
    "groupKey": "thien_nhien",
    "category": "prop",
    "aspect": 2.3333,
    "viewBox": "0 0 280 120",
    "tags": [
      "thien",
      "nhien",
      "mat",
      "nuoc",
      "song",
      "ho",
      "bien",
      "gon",
      "song"
    ]
  },
  "thien_nhien_tang_da_co": {
    "name": "Tảng đá & Khóm cỏ",
    "group": "Thiên nhiên",
    "groupKey": "thien_nhien",
    "category": "prop",
    "aspect": 1.5385,
    "viewBox": "0 0 200 130",
    "tags": [
      "thien",
      "nhien",
      "tang",
      "da",
      "khom",
      "co",
      "tien",
      "canh",
      "cong",
      "vien"
    ]
  },
  "thien_nhien_duong_mon": {
    "name": "Con đường mòn phối cảnh",
    "group": "Thiên nhiên",
    "groupKey": "thien_nhien",
    "category": "prop",
    "aspect": 2,
    "viewBox": "0 0 280 140",
    "tags": [
      "thien",
      "nhien",
      "duong",
      "mon",
      "cong",
      "vien",
      "rung",
      "phoi",
      "canh"
    ]
  },
  "ho_tro_san_gach_phoi_canh": {
    "name": "Sàn gạch phối cảnh",
    "group": "Phối cảnh & Ánh sáng",
    "groupKey": "ho_tro",
    "category": "background",
    "aspect": 1.75,
    "viewBox": "0 0 280 160",
    "tags": [
      "ho",
      "tro",
      "san",
      "gach",
      "phoi",
      "canh",
      "1",
      "diem",
      "tu",
      "dat",
      "nhan",
      "vat",
      "floor",
      "grid"
    ]
  },
  "ho_tro_goc_phong_1_diem": {
    "name": "Khung phòng 1 điểm tụ",
    "group": "Phối cảnh & Ánh sáng",
    "groupKey": "ho_tro",
    "category": "background",
    "aspect": 1.75,
    "viewBox": "0 0 280 160",
    "tags": [
      "ho",
      "tro",
      "goc",
      "phong",
      "noi",
      "that",
      "1",
      "diem",
      "tu",
      "background",
      "room"
    ]
  },
  "ho_tro_pho_hem_1_diem": {
    "name": "Con phố / Hẻm 1 điểm tụ",
    "group": "Phối cảnh & Ánh sáng",
    "groupKey": "ho_tro",
    "category": "background",
    "aspect": 1.75,
    "viewBox": "0 0 280 160",
    "tags": [
      "ho",
      "tro",
      "pho",
      "hem",
      "duong",
      "pho",
      "1",
      "diem",
      "tu",
      "background",
      "street"
    ]
  },
  "ho_tro_hanh_lang_phoi_canh": {
    "name": "Hành lang phối cảnh",
    "group": "Phối cảnh & Ánh sáng",
    "groupKey": "ho_tro",
    "category": "background",
    "aspect": 1.75,
    "viewBox": "0 0 280 160",
    "tags": [
      "ho",
      "tro",
      "hanh",
      "lang",
      "truong",
      "hoc",
      "chung",
      "cu",
      "1",
      "diem",
      "tu",
      "corridor"
    ]
  },
  "ho_tro_luoi_3_diem_tu": {
    "name": "Lưới 3 điểm tụ",
    "group": "Phối cảnh & Ánh sáng",
    "groupKey": "ho_tro",
    "category": "background",
    "aspect": 1.5,
    "viewBox": "0 0 240 160",
    "tags": [
      "ho",
      "tro",
      "luoi",
      "3",
      "diem",
      "tu",
      "goc",
      "cao",
      "goc",
      "thap",
      "perspective",
      "grid"
    ]
  },
  "ho_tro_khung_tien_canh_vignette": {
    "name": "Khung tối tiền cảnh (Vignette)",
    "group": "Phối cảnh & Ánh sáng",
    "groupKey": "ho_tro",
    "category": "background",
    "aspect": 1.75,
    "viewBox": "0 0 280 160",
    "tags": [
      "ho",
      "tro",
      "khung",
      "tien",
      "canh",
      "vignette",
      "chieu",
      "sau",
      "tap",
      "trung",
      "goc",
      "quay"
    ]
  },
  "ho_tro_bong_do_mat_dat": {
    "name": "Dải bóng đổ mặt đất",
    "group": "Phối cảnh & Ánh sáng",
    "groupKey": "ho_tro",
    "category": "background",
    "aspect": 2.75,
    "viewBox": "0 0 220 80",
    "tags": [
      "ho",
      "tro",
      "bong",
      "do",
      "mat",
      "dat",
      "nhan",
      "vat",
      "do",
      "vat",
      "ground",
      "shadow"
    ]
  },
  "ho_tro_bo_cuc_3_o_manga": {
    "name": "Bố cục 3 ô truyện (Manga)",
    "group": "Phối cảnh & Ánh sáng",
    "groupKey": "ho_tro",
    "category": "background",
    "aspect": 0.7692,
    "viewBox": "0 0 200 260",
    "tags": [
      "ho",
      "tro",
      "bo",
      "cuc",
      "3",
      "o",
      "manga",
      "panel",
      "layout",
      "chia",
      "khung"
    ]
  },
  "ho_tro_bo_cuc_4_o_manga": {
    "name": "Bố cục 4 ô (2x2)",
    "group": "Phối cảnh & Ánh sáng",
    "groupKey": "ho_tro",
    "category": "background",
    "aspect": 1.2,
    "viewBox": "0 0 240 200",
    "tags": [
      "ho",
      "tro",
      "bo",
      "cuc",
      "4",
      "o",
      "yonkoma",
      "manga",
      "panel",
      "layout",
      "chia",
      "khung"
    ]
  },
  "ho_tro_nen_troi_hoang_hon": {
    "name": "Nền trời sọc hoàng hôn",
    "group": "Phối cảnh & Ánh sáng",
    "groupKey": "ho_tro",
    "category": "background",
    "aspect": 1.75,
    "viewBox": "0 0 280 160",
    "tags": [
      "ho",
      "tro",
      "nen",
      "troi",
      "hoang",
      "hon",
      "chieu",
      "ta",
      "may",
      "xa",
      "sky",
      "backdrop"
    ]
  },
  "iso_nen_luoi_phang_lon": {
    "name": "Lưới isometric phẳng (8×8)",
    "group": "Nền Isometric",
    "groupKey": "iso_nen",
    "category": "background",
    "aspect": 1.8627,
    "viewBox": "0 0 380 204",
    "tags": [
      "iso",
      "nen",
      "luoi",
      "phang",
      "grid",
      "isometric",
      "2",
      "1",
      "dung",
      "canh"
    ]
  },
  "iso_nen_luoi_duong_doc": {
    "name": "Lưới trục 3D (XYZ)",
    "group": "Nền Isometric",
    "groupKey": "iso_nen",
    "category": "background",
    "aspect": 1.0596,
    "viewBox": "0 0 249 235",
    "tags": [
      "iso",
      "nen",
      "luoi",
      "truc",
      "3d",
      "xyz",
      "cube",
      "guide",
      "isometric"
    ]
  },
  "iso_nen_san_gach_caro": {
    "name": "Sàn gạch caro (6×6)",
    "group": "Nền Isometric",
    "groupKey": "iso_nen",
    "category": "background",
    "aspect": 1.7801,
    "viewBox": "0 0 340 191",
    "tags": [
      "iso",
      "nen",
      "san",
      "gach",
      "caro",
      "trang",
      "xam",
      "checkered",
      "floor"
    ]
  },
  "iso_nen_san_go_dai": {
    "name": "Sàn gỗ ván dài (6×6)",
    "group": "Nền Isometric",
    "groupKey": "iso_nen",
    "category": "background",
    "aspect": 1.7801,
    "viewBox": "0 0 340 191",
    "tags": [
      "iso",
      "nen",
      "san",
      "go",
      "van",
      "dai",
      "wood",
      "floor",
      "room"
    ]
  },
  "iso_nen_phong_cat_goc": {
    "name": "Khung phòng cắt góc (4×4)",
    "group": "Nền Isometric",
    "groupKey": "iso_nen",
    "category": "background",
    "aspect": 1.1905,
    "viewBox": "0 0 300 252",
    "tags": [
      "iso",
      "nen",
      "phong",
      "cat",
      "goc",
      "cutaway",
      "room",
      "interior"
    ]
  },
  "iso_nen_phong_lon_cat_goc": {
    "name": "Khung phòng rộng (6×5)",
    "group": "Nền Isometric",
    "groupKey": "iso_nen",
    "category": "background",
    "aspect": 1.2894,
    "viewBox": "0 0 352 273",
    "tags": [
      "iso",
      "nen",
      "phong",
      "lon",
      "cat",
      "goc",
      "cutaway",
      "room",
      "studio",
      "office"
    ]
  },
  "iso_nen_khung_dat_noi": {
    "name": "Bệ đảo đất nổi (6×6)",
    "group": "Nền Isometric",
    "groupKey": "iso_nen",
    "category": "background",
    "aspect": 1.6268,
    "viewBox": "0 0 340 209",
    "tags": [
      "iso",
      "nen",
      "dao",
      "dat",
      "noi",
      "terrain",
      "slab",
      "diorama"
    ]
  },
  "iso_nen_duong_pho_ngatu": {
    "name": "Mặt bằng ngã tư (6×6)",
    "group": "Nền Isometric",
    "groupKey": "iso_nen",
    "category": "background",
    "aspect": 1.7801,
    "viewBox": "0 0 340 191",
    "tags": [
      "iso",
      "nen",
      "duong",
      "pho",
      "nga",
      "tu",
      "city",
      "block",
      "base"
    ]
  },
  "iso_nen_cong_vien_nen": {
    "name": "Mặt bằng công viên (6×6)",
    "group": "Nền Isometric",
    "groupKey": "iso_nen",
    "category": "background",
    "aspect": 1.7801,
    "viewBox": "0 0 340 191",
    "tags": [
      "iso",
      "nen",
      "cong",
      "vien",
      "loi",
      "di",
      "tham",
      "co",
      "park",
      "base"
    ]
  },
  "iso_nen_do_thi_nen": {
    "name": "Mặt bằng khu phố chia lô (8×8)",
    "group": "Nền Isometric",
    "groupKey": "iso_nen",
    "category": "background",
    "aspect": 1.8009,
    "viewBox": "0 0 380 211",
    "tags": [
      "iso",
      "nen",
      "do",
      "thi",
      "khu",
      "pho",
      "chia",
      "lo",
      "city",
      "grid",
      "block"
    ]
  },
  "iso_gach_co_phang": {
    "name": "Gạch cỏ phẳng",
    "group": "Isometric · Gạch & Địa hình",
    "groupKey": "iso_gach",
    "category": "prop",
    "aspect": 1.4962,
    "viewBox": "0 0 196 131",
    "tags": [
      "iso",
      "gach",
      "co",
      "phang",
      "grass",
      "tile",
      "block"
    ]
  },
  "iso_gach_dat_khoi": {
    "name": "Khối đất cắt lớp",
    "group": "Isometric · Gạch & Địa hình",
    "groupKey": "iso_gach",
    "category": "prop",
    "aspect": 1.2727,
    "viewBox": "0 0 196 154",
    "tags": [
      "iso",
      "gach",
      "dat",
      "khoi",
      "soil",
      "block",
      "cutaway"
    ]
  },
  "iso_gach_be_tong": {
    "name": "Gạch vỉa hè bê tông",
    "group": "Isometric · Gạch & Địa hình",
    "groupKey": "iso_gach",
    "category": "prop",
    "aspect": 1.6198,
    "viewBox": "0 0 196 121",
    "tags": [
      "iso",
      "gach",
      "be",
      "tong",
      "via",
      "he",
      "pavement",
      "tile"
    ]
  },
  "iso_gach_go_san": {
    "name": "Ô ván gỗ lát sàn",
    "group": "Isometric · Gạch & Địa hình",
    "groupKey": "iso_gach",
    "category": "prop",
    "aspect": 1.6471,
    "viewBox": "0 0 196 119",
    "tags": [
      "iso",
      "gach",
      "go",
      "san",
      "wood",
      "plank",
      "tile"
    ]
  },
  "iso_gach_duong_thang": {
    "name": "Đường nhựa thẳng",
    "group": "Isometric · Gạch & Địa hình",
    "groupKey": "iso_gach",
    "category": "prop",
    "aspect": 1.6207,
    "viewBox": "0 0 188 116",
    "tags": [
      "iso",
      "gach",
      "duong",
      "thang",
      "road",
      "tile",
      "straight"
    ]
  },
  "iso_gach_duong_goc": {
    "name": "Đường nhựa góc 90°",
    "group": "Isometric · Gạch & Địa hình",
    "groupKey": "iso_gach",
    "category": "prop",
    "aspect": 1.6207,
    "viewBox": "0 0 188 116",
    "tags": [
      "iso",
      "gach",
      "duong",
      "goc",
      "cua",
      "corner",
      "road",
      "tile"
    ]
  },
  "iso_gach_duong_nga_ba": {
    "name": "Đường ngã ba (chữ T)",
    "group": "Isometric · Gạch & Địa hình",
    "groupKey": "iso_gach",
    "category": "prop",
    "aspect": 1.6207,
    "viewBox": "0 0 188 116",
    "tags": [
      "iso",
      "gach",
      "duong",
      "nga",
      "ba",
      "t",
      "junction",
      "road"
    ]
  },
  "iso_gach_duong_nga_tu": {
    "name": "Đường ngã tư có vạch",
    "group": "Isometric · Gạch & Địa hình",
    "groupKey": "iso_gach",
    "category": "prop",
    "aspect": 1.6207,
    "viewBox": "0 0 188 116",
    "tags": [
      "iso",
      "gach",
      "duong",
      "nga",
      "tu",
      "crossroads",
      "zebra"
    ]
  },
  "iso_gach_nuoc_song": {
    "name": "Ô mặt nước kênh/sông",
    "group": "Isometric · Gạch & Địa hình",
    "groupKey": "iso_gach",
    "category": "prop",
    "aspect": 1.4574,
    "viewBox": "0 0 188 129",
    "tags": [
      "iso",
      "gach",
      "nuoc",
      "song",
      "kenh",
      "water",
      "tile"
    ]
  },
  "iso_gach_cau_thang": {
    "name": "Cầu thang 4 bậc",
    "group": "Isometric · Gạch & Địa hình",
    "groupKey": "iso_gach",
    "category": "prop",
    "aspect": 1.5652,
    "viewBox": "0 0 180 115",
    "tags": [
      "iso",
      "gach",
      "cau",
      "thang",
      "bac",
      "stairs",
      "steps"
    ]
  },
  "iso_gach_doc_nghieng": {
    "name": "Đường dốc nghiêng (Ramp)",
    "group": "Isometric · Gạch & Địa hình",
    "groupKey": "iso_gach",
    "category": "prop",
    "aspect": 1.7407,
    "viewBox": "0 0 188 108",
    "tags": [
      "iso",
      "gach",
      "doc",
      "nghieng",
      "ramp",
      "slope",
      "xe"
    ]
  },
  "iso_gach_tuong_thang": {
    "name": "Mảng tường gạch mô-đun",
    "group": "Isometric · Gạch & Địa hình",
    "groupKey": "iso_gach",
    "category": "prop",
    "aspect": 0.9424,
    "viewBox": "0 0 131 139",
    "tags": [
      "iso",
      "gach",
      "tuong",
      "thang",
      "brick",
      "wall",
      "modular"
    ]
  },
  "iso_gach_tuong_cua_so": {
    "name": "Mảng tường có cửa sổ",
    "group": "Isometric · Gạch & Địa hình",
    "groupKey": "iso_gach",
    "category": "prop",
    "aspect": 0.9424,
    "viewBox": "0 0 131 139",
    "tags": [
      "iso",
      "gach",
      "tuong",
      "cua",
      "so",
      "window",
      "wall",
      "modular"
    ]
  },
  "iso_gach_tuong_cua_ra_vao": {
    "name": "Mảng tường có cửa đi",
    "group": "Isometric · Gạch & Địa hình",
    "groupKey": "iso_gach",
    "category": "prop",
    "aspect": 0.9424,
    "viewBox": "0 0 131 139",
    "tags": [
      "iso",
      "gach",
      "tuong",
      "cua",
      "di",
      "doorway",
      "wall",
      "modular"
    ]
  },
  "iso_nha_cap_4_mai_ngoi": {
    "name": "Nhà cấp 4 mái ngói",
    "group": "Isometric · Kiến trúc & Nhà",
    "groupKey": "iso_nha",
    "category": "prop",
    "aspect": 1.3718,
    "viewBox": "0 0 214 156",
    "tags": [
      "iso",
      "nha",
      "cap",
      "4",
      "mai",
      "ngoi",
      "viet",
      "nam",
      "house"
    ]
  },
  "iso_nha_ong_2_tang": {
    "name": "Nhà ống 2 tầng ban công",
    "group": "Isometric · Kiến trúc & Nhà",
    "groupKey": "iso_nha",
    "category": "prop",
    "aspect": 1.0112,
    "viewBox": "0 0 181 179",
    "tags": [
      "iso",
      "nha",
      "ong",
      "2",
      "tang",
      "ban",
      "cong",
      "pho",
      "viet",
      "nam"
    ]
  },
  "iso_nha_ong_3_tang": {
    "name": "Nhà ống 3 tầng + bồn nước",
    "group": "Isometric · Kiến trúc & Nhà",
    "groupKey": "iso_nha",
    "category": "prop",
    "aspect": 0.8298,
    "viewBox": "0 0 156 188",
    "tags": [
      "iso",
      "nha",
      "ong",
      "3",
      "tang",
      "bon",
      "nuoc",
      "pho",
      "viet",
      "nam"
    ]
  },
  "iso_nha_pho_cua_hang": {
    "name": "Nhà phố cửa hàng mái bạt",
    "group": "Isometric · Kiến trúc & Nhà",
    "groupKey": "iso_nha",
    "category": "prop",
    "aspect": 1.1145,
    "viewBox": "0 0 185 166",
    "tags": [
      "iso",
      "nha",
      "pho",
      "cua",
      "hang",
      "mai",
      "bat",
      "shop",
      "storefront"
    ]
  },
  "iso_nha_chung_cu_mini": {
    "name": "Chung cư 4 tầng",
    "group": "Isometric · Kiến trúc & Nhà",
    "groupKey": "iso_nha",
    "category": "prop",
    "aspect": 0.7512,
    "viewBox": "0 0 157 209",
    "tags": [
      "iso",
      "nha",
      "chung",
      "cu",
      "4",
      "tang",
      "apartment",
      "building"
    ]
  },
  "iso_nha_cao_oc_van_phong": {
    "name": "Cao ốc kính văn phòng",
    "group": "Isometric · Kiến trúc & Nhà",
    "groupKey": "iso_nha",
    "category": "prop",
    "aspect": 0.6887,
    "viewBox": "0 0 146 212",
    "tags": [
      "iso",
      "nha",
      "cao",
      "oc",
      "van",
      "phong",
      "skyscraper",
      "tower"
    ]
  },
  "iso_nha_truong_hoc": {
    "name": "Tòa nhà trường học",
    "group": "Isometric · Kiến trúc & Nhà",
    "groupKey": "iso_nha",
    "category": "prop",
    "aspect": 1.05,
    "viewBox": "0 0 168 160",
    "tags": [
      "iso",
      "nha",
      "truong",
      "hoc",
      "school",
      "building",
      "clock"
    ]
  },
  "iso_nha_quan_ca_phe": {
    "name": "Quán cà phê góc phố",
    "group": "Isometric · Kiến trúc & Nhà",
    "groupKey": "iso_nha",
    "category": "prop",
    "aspect": 1.1731,
    "viewBox": "0 0 183 156",
    "tags": [
      "iso",
      "nha",
      "quan",
      "ca",
      "phe",
      "coffee",
      "shop",
      "corner"
    ]
  },
  "iso_nha_nha_kho": {
    "name": "Nhà kho cửa cuốn lớn",
    "group": "Isometric · Kiến trúc & Nhà",
    "groupKey": "iso_nha",
    "category": "prop",
    "aspect": 1.1974,
    "viewBox": "0 0 182 152",
    "tags": [
      "iso",
      "nha",
      "kho",
      "nha",
      "xuong",
      "warehouse",
      "industrial"
    ]
  },
  "iso_nha_benh_vien": {
    "name": "Tòa nhà y tế / Bệnh viện",
    "group": "Isometric · Kiến trúc & Nhà",
    "groupKey": "iso_nha",
    "category": "prop",
    "aspect": 0.96,
    "viewBox": "0 0 168 175",
    "tags": [
      "iso",
      "nha",
      "benh",
      "vien",
      "tram",
      "y",
      "te",
      "hospital",
      "clinic"
    ]
  },
  "iso_nha_cho_mai_vom": {
    "name": "Nhà lồng chợ mái vòm",
    "group": "Isometric · Kiến trúc & Nhà",
    "groupKey": "iso_nha",
    "category": "prop",
    "aspect": 1.2168,
    "viewBox": "0 0 174 143",
    "tags": [
      "iso",
      "nha",
      "cho",
      "mai",
      "vom",
      "market",
      "hall"
    ]
  },
  "iso_nha_vong_cong_vien": {
    "name": "Chòi nghỉ công viên (Gazebo)",
    "group": "Isometric · Kiến trúc & Nhà",
    "groupKey": "iso_nha",
    "category": "prop",
    "aspect": 1.2933,
    "viewBox": "0 0 194 150",
    "tags": [
      "iso",
      "nha",
      "choi",
      "nghi",
      "cong",
      "vien",
      "gazebo",
      "pavilion"
    ]
  },
  "iso_nha_cau_vuot_bo": {
    "name": "Cầu bắc qua kênh",
    "group": "Isometric · Kiến trúc & Nhà",
    "groupKey": "iso_nha",
    "category": "prop",
    "aspect": 1.2701,
    "viewBox": "0 0 174 137",
    "tags": [
      "iso",
      "nha",
      "cau",
      "vuot",
      "kenh",
      "bridge"
    ]
  },
  "iso_nha_cua_cong_ngo": {
    "name": "Cổng ngõ mái ngói",
    "group": "Isometric · Kiến trúc & Nhà",
    "groupKey": "iso_nha",
    "category": "prop",
    "aspect": 1.1879,
    "viewBox": "0 0 177 149",
    "tags": [
      "iso",
      "nha",
      "cua",
      "cong",
      "ngo",
      "entrance",
      "gate",
      "roof"
    ]
  },
  "iso_nha_tram_xe_buyt": {
    "name": "Nhà chờ xe buýt",
    "group": "Isometric · Kiến trúc & Nhà",
    "groupKey": "iso_nha",
    "category": "prop",
    "aspect": 1.102,
    "viewBox": "0 0 162 147",
    "tags": [
      "iso",
      "nha",
      "tram",
      "xe",
      "buyt",
      "bus",
      "shelter",
      "stop"
    ]
  },
  "iso_nt_giuong_don": {
    "name": "Giường ngủ đơn",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 1.2042,
    "viewBox": "0 0 171 142",
    "tags": [
      "iso",
      "nt",
      "giuong",
      "don",
      "phong",
      "ngu",
      "single",
      "bed"
    ]
  },
  "iso_nt_giuong_doi": {
    "name": "Giường ngủ đôi",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 1.2966,
    "viewBox": "0 0 188 145",
    "tags": [
      "iso",
      "nt",
      "giuong",
      "doi",
      "phong",
      "ngu",
      "double",
      "bed"
    ]
  },
  "iso_nt_tu_dau_giuong": {
    "name": "Tủ đầu giường + Đèn ngủ",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 1.0086,
    "viewBox": "0 0 117 116",
    "tags": [
      "iso",
      "nt",
      "tu",
      "dau",
      "giuong",
      "den",
      "ngu",
      "nightstand",
      "lamp"
    ]
  },
  "iso_nt_tu_quan_ao": {
    "name": "Tủ quần áo 2 cánh",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 0.8385,
    "viewBox": "0 0 135 161",
    "tags": [
      "iso",
      "nt",
      "tu",
      "quan",
      "ao",
      "wardrobe",
      "closet"
    ]
  },
  "iso_nt_ban_hoc_laptop": {
    "name": "Bàn học có laptop",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 1.184,
    "viewBox": "0 0 148 125",
    "tags": [
      "iso",
      "nt",
      "ban",
      "hoc",
      "laptop",
      "desk",
      "study"
    ]
  },
  "iso_nt_ban_lam_viec_pc": {
    "name": "Bàn làm việc 2 màn hình",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 1.0719,
    "viewBox": "0 0 149 139",
    "tags": [
      "iso",
      "nt",
      "ban",
      "lam",
      "viec",
      "pc",
      "dual",
      "monitor",
      "office",
      "desk"
    ]
  },
  "iso_nt_ghe_xoay": {
    "name": "Ghế xoay văn phòng",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 0.825,
    "viewBox": "0 0 99 120",
    "tags": [
      "iso",
      "nt",
      "ghe",
      "xoay",
      "van",
      "phong",
      "office",
      "chair"
    ]
  },
  "iso_nt_ghe_don_go": {
    "name": "Ghế gỗ tựa lưng",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 0.8908,
    "viewBox": "0 0 106 119",
    "tags": [
      "iso",
      "nt",
      "ghe",
      "don",
      "go",
      "wooden",
      "chair"
    ]
  },
  "iso_nt_sofa_dai": {
    "name": "Ghế sofa 3 chỗ",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 1.186,
    "viewBox": "0 0 153 129",
    "tags": [
      "iso",
      "nt",
      "sofa",
      "dai",
      "phong",
      "khach",
      "couch"
    ]
  },
  "iso_nt_sofa_goc_l": {
    "name": "Sofa góc chữ L",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 1.5556,
    "viewBox": "0 0 182 117",
    "tags": [
      "iso",
      "nt",
      "sofa",
      "goc",
      "chu",
      "l",
      "phong",
      "khach",
      "sectional"
    ]
  },
  "iso_nt_ban_tra_thap": {
    "name": "Bàn trà thấp phòng khách",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 1.4135,
    "viewBox": "0 0 147 104",
    "tags": [
      "iso",
      "nt",
      "ban",
      "tra",
      "thap",
      "coffee",
      "table"
    ]
  },
  "iso_nt_ke_tv": {
    "name": "Kệ tivi & TV phẳng",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 1.1119,
    "viewBox": "0 0 149 134",
    "tags": [
      "iso",
      "nt",
      "ke",
      "tivi",
      "tv",
      "man",
      "hinh",
      "phong",
      "khach"
    ]
  },
  "iso_nt_ke_sach_cao": {
    "name": "Kệ sách đứng 4 tầng",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 0.8322,
    "viewBox": "0 0 124 149",
    "tags": [
      "iso",
      "nt",
      "ke",
      "sach",
      "cao",
      "bookshelf"
    ]
  },
  "iso_nt_ban_an_4_ghe": {
    "name": "Bộ bàn ăn & 4 ghế",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 1.3364,
    "viewBox": "0 0 147 110",
    "tags": [
      "iso",
      "nt",
      "ban",
      "an",
      "gia",
      "dinh",
      "4",
      "ghe",
      "dining",
      "set"
    ]
  },
  "iso_nt_ban_cafe_tron": {
    "name": "Bàn cafe tròn & 2 ghế",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 1.2418,
    "viewBox": "0 0 113 91",
    "tags": [
      "iso",
      "nt",
      "ban",
      "cafe",
      "tron",
      "2",
      "ghe",
      "cafe",
      "set"
    ]
  },
  "iso_nt_quay_bar": {
    "name": "Quầy pha chế / Lễ tân chữ L",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 1.5702,
    "viewBox": "0 0 179 114",
    "tags": [
      "iso",
      "nt",
      "quay",
      "bar",
      "le",
      "tan",
      "thu",
      "ngan",
      "counter"
    ]
  },
  "iso_nt_ke_bep_bep_ga": {
    "name": "Tủ bếp có bồn rửa & bếp nấu",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 1.2605,
    "viewBox": "0 0 150 119",
    "tags": [
      "iso",
      "nt",
      "ke",
      "bep",
      "bon",
      "rua",
      "bep",
      "ga",
      "kitchen",
      "counter"
    ]
  },
  "iso_nt_tu_lanh": {
    "name": "Tủ lạnh 2 cánh",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 0.8227,
    "viewBox": "0 0 116 141",
    "tags": [
      "iso",
      "nt",
      "tu",
      "lanh",
      "nha",
      "bep",
      "fridge"
    ]
  },
  "iso_nt_may_giat": {
    "name": "Máy giặt cửa trước",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 1.0336,
    "viewBox": "0 0 123 119",
    "tags": [
      "iso",
      "nt",
      "may",
      "giat",
      "cua",
      "truoc",
      "washing",
      "machine"
    ]
  },
  "iso_nt_bon_tam": {
    "name": "Bồn tắm sứ",
    "group": "Isometric · Nội thất",
    "groupKey": "iso_nt",
    "category": "prop",
    "aspect": 1.3303,
    "viewBox": "0 0 145 109",
    "tags": [
      "iso",
      "nt",
      "bon",
      "tam",
      "nha",
      "tam",
      "bathtub"
    ]
  },
  "iso_dc_ban_hoc_sinh": {
    "name": "Bàn học sinh liền ghế",
    "group": "Isometric · Đạo cụ & Kho",
    "groupKey": "iso_dc",
    "category": "prop",
    "aspect": 1.3,
    "viewBox": "0 0 143 110",
    "tags": [
      "iso",
      "dc",
      "ban",
      "hoc",
      "sinh",
      "truong",
      "hoc",
      "school",
      "desk"
    ]
  },
  "iso_dc_bang_phan": {
    "name": "Bảng phấn chân đứng",
    "group": "Isometric · Đạo cụ & Kho",
    "groupKey": "iso_dc",
    "category": "prop",
    "aspect": 0.9478,
    "viewBox": "0 0 127 134",
    "tags": [
      "iso",
      "dc",
      "bang",
      "phan",
      "bang",
      "trang",
      "whiteboard",
      "easel"
    ]
  },
  "iso_dc_tu_locker": {
    "name": "Tủ locker 3 khoang",
    "group": "Isometric · Đạo cụ & Kho",
    "groupKey": "iso_dc",
    "category": "prop",
    "aspect": 0.9067,
    "viewBox": "0 0 136 150",
    "tags": [
      "iso",
      "dc",
      "tu",
      "locker",
      "ca",
      "nhan",
      "truong",
      "hoc",
      "gym"
    ]
  },
  "iso_dc_may_in_photo": {
    "name": "Máy photocopy / In văn phòng",
    "group": "Isometric · Đạo cụ & Kho",
    "groupKey": "iso_dc",
    "category": "prop",
    "aspect": 1.065,
    "viewBox": "0 0 131 123",
    "tags": [
      "iso",
      "dc",
      "may",
      "in",
      "photocopy",
      "office",
      "printer"
    ]
  },
  "iso_dc_ban_hop_dai": {
    "name": "Bàn họp văn phòng dài",
    "group": "Isometric · Đạo cụ & Kho",
    "groupKey": "iso_dc",
    "category": "prop",
    "aspect": 1.4375,
    "viewBox": "0 0 161 112",
    "tags": [
      "iso",
      "dc",
      "ban",
      "hop",
      "dai",
      "conference",
      "table"
    ]
  },
  "iso_dc_ke_kho_hang": {
    "name": "Kệ sắt chứa thùng carton",
    "group": "Isometric · Đạo cụ & Kho",
    "groupKey": "iso_dc",
    "category": "prop",
    "aspect": 0.8986,
    "viewBox": "0 0 133 148",
    "tags": [
      "iso",
      "dc",
      "ke",
      "kho",
      "hang",
      "storage",
      "rack",
      "boxes",
      "warehouse"
    ]
  },
  "iso_dc_thung_carton_chong": {
    "name": "Chồng thùng carton",
    "group": "Isometric · Đạo cụ & Kho",
    "groupKey": "iso_dc",
    "category": "prop",
    "aspect": 1.2269,
    "viewBox": "0 0 146 119",
    "tags": [
      "iso",
      "dc",
      "thung",
      "carton",
      "chong",
      "hop",
      "giao",
      "hang",
      "cardboard",
      "boxes"
    ]
  },
  "iso_dc_pallet_go": {
    "name": "Tấm pallet gỗ kê hàng",
    "group": "Isometric · Đạo cụ & Kho",
    "groupKey": "iso_dc",
    "category": "prop",
    "aspect": 1.5728,
    "viewBox": "0 0 162 103",
    "tags": [
      "iso",
      "dc",
      "pallet",
      "go",
      "ke",
      "hang",
      "warehouse"
    ]
  },
  "iso_dc_may_atm": {
    "name": "Trụ máy ATM",
    "group": "Isometric · Đạo cụ & Kho",
    "groupKey": "iso_dc",
    "category": "prop",
    "aspect": 0.8686,
    "viewBox": "0 0 119 137",
    "tags": [
      "iso",
      "dc",
      "may",
      "atm",
      "ngan",
      "hang",
      "rut",
      "tien"
    ]
  },
  "iso_dc_may_ban_nuoc": {
    "name": "Máy bán nước tự động",
    "group": "Isometric · Đạo cụ & Kho",
    "groupKey": "iso_dc",
    "category": "prop",
    "aspect": 0.7801,
    "viewBox": "0 0 110 141",
    "tags": [
      "iso",
      "dc",
      "may",
      "ban",
      "nuoc",
      "tu",
      "dong",
      "vending",
      "machine"
    ]
  },
  "iso_dc_may_server_rack": {
    "name": "Tủ máy chủ (Server Rack)",
    "group": "Isometric · Đạo cụ & Kho",
    "groupKey": "iso_dc",
    "category": "prop",
    "aspect": 0.7718,
    "viewBox": "0 0 115 149",
    "tags": [
      "iso",
      "dc",
      "may",
      "server",
      "rack",
      "data",
      "center",
      "ky",
      "thuat"
    ]
  },
  "iso_dc_den_cay_dung": {
    "name": "Đèn cây đứng",
    "group": "Isometric · Đạo cụ & Kho",
    "groupKey": "iso_dc",
    "category": "prop",
    "aspect": 0.6504,
    "viewBox": "0 0 80 123",
    "tags": [
      "iso",
      "dc",
      "den",
      "cay",
      "dung",
      "floor",
      "lamp"
    ]
  },
  "iso_dc_tham_trai_san": {
    "name": "Thảm chữ nhật trải sàn",
    "group": "Isometric · Đạo cụ & Kho",
    "groupKey": "iso_dc",
    "category": "prop",
    "aspect": 1.6923,
    "viewBox": "0 0 176 104",
    "tags": [
      "iso",
      "dc",
      "tham",
      "trai",
      "san",
      "rug",
      "carpet"
    ]
  },
  "iso_dc_chau_cay_van_phong": {
    "name": "Chậu cây góc phòng",
    "group": "Isometric · Đạo cụ & Kho",
    "groupKey": "iso_dc",
    "category": "prop",
    "aspect": 0.7685,
    "viewBox": "0 0 83 108",
    "tags": [
      "iso",
      "dc",
      "chau",
      "cay",
      "van",
      "phong",
      "indoor",
      "plant",
      "pot"
    ]
  },
  "iso_nc_cot_den_duong": {
    "name": "Cột đèn đường phố",
    "group": "Isometric · Ngoại cảnh",
    "groupKey": "iso_nc",
    "category": "prop",
    "aspect": 0.748,
    "viewBox": "0 0 95 127",
    "tags": [
      "iso",
      "nc",
      "cot",
      "den",
      "duong",
      "streetlight",
      "lamp"
    ]
  },
  "iso_nc_cot_dien_bien_ap": {
    "name": "Cột điện & Biến áp",
    "group": "Isometric · Ngoại cảnh",
    "groupKey": "iso_nc",
    "category": "prop",
    "aspect": 0.6299,
    "viewBox": "0 0 80 127",
    "tags": [
      "iso",
      "nc",
      "cot",
      "dien",
      "bien",
      "ap",
      "utility",
      "pole",
      "viet",
      "nam"
    ]
  },
  "iso_nc_den_giao_thong": {
    "name": "Trụ đèn giao thông",
    "group": "Isometric · Ngoại cảnh",
    "groupKey": "iso_nc",
    "category": "prop",
    "aspect": 0.6015,
    "viewBox": "0 0 80 133",
    "tags": [
      "iso",
      "nc",
      "den",
      "giao",
      "thong",
      "traffic",
      "light"
    ]
  },
  "iso_nc_ghe_da_cong_vien": {
    "name": "Ghế băng công viên",
    "group": "Isometric · Ngoại cảnh",
    "groupKey": "iso_nc",
    "category": "prop",
    "aspect": 1.1429,
    "viewBox": "0 0 128 112",
    "tags": [
      "iso",
      "nc",
      "ghe",
      "da",
      "cong",
      "vien",
      "park",
      "bench"
    ]
  },
  "iso_nc_dai_phun_nuoc": {
    "name": "Đài phun nước 2 tầng",
    "group": "Isometric · Ngoại cảnh",
    "groupKey": "iso_nc",
    "category": "prop",
    "aspect": 1.1212,
    "viewBox": "0 0 111 99",
    "tags": [
      "iso",
      "nc",
      "dai",
      "phun",
      "nuoc",
      "cong",
      "vien",
      "fountain"
    ]
  },
  "iso_nc_thung_rac_doi": {
    "name": "Thùng rác phân loại đôi",
    "group": "Isometric · Ngoại cảnh",
    "groupKey": "iso_nc",
    "category": "prop",
    "aspect": 1.1154,
    "viewBox": "0 0 116 104",
    "tags": [
      "iso",
      "nc",
      "thung",
      "rac",
      "doi",
      "cong",
      "vien",
      "duong",
      "pho",
      "trash",
      "bin"
    ]
  },
  "iso_nc_hop_thu_buu_dien": {
    "name": "Trụ hộp thư công cộng",
    "group": "Isometric · Ngoại cảnh",
    "groupKey": "iso_nc",
    "category": "prop",
    "aspect": 0.8286,
    "viewBox": "0 0 87 105",
    "tags": [
      "iso",
      "nc",
      "hop",
      "thu",
      "buu",
      "dien",
      "mailbox",
      "post"
    ]
  },
  "iso_nc_bien_quang_cao": {
    "name": "Bảng hiệu hộp đứng",
    "group": "Isometric · Ngoại cảnh",
    "groupKey": "iso_nc",
    "category": "prop",
    "aspect": 0.7913,
    "viewBox": "0 0 91 115",
    "tags": [
      "iso",
      "nc",
      "bien",
      "quang",
      "cao",
      "standee",
      "billboard",
      "sign"
    ]
  },
  "iso_nc_hang_rao_sat": {
    "name": "Hàng rào sắt công viên",
    "group": "Isometric · Ngoại cảnh",
    "groupKey": "iso_nc",
    "category": "prop",
    "aspect": 1.069,
    "viewBox": "0 0 124 116",
    "tags": [
      "iso",
      "nc",
      "hang",
      "rao",
      "sat",
      "cong",
      "vien",
      "iron",
      "fence"
    ]
  },
  "iso_nc_hang_rao_go": {
    "name": "Hàng rào gỗ sân vườn",
    "group": "Isometric · Ngoại cảnh",
    "groupKey": "iso_nc",
    "category": "prop",
    "aspect": 1.1132,
    "viewBox": "0 0 118 106",
    "tags": [
      "iso",
      "nc",
      "hang",
      "rao",
      "go",
      "san",
      "vuon",
      "wooden",
      "fence"
    ]
  },
  "iso_nc_cot_chan_xe": {
    "name": "Bộ 3 cọc chắn vỉa hè",
    "group": "Isometric · Ngoại cảnh",
    "groupKey": "iso_nc",
    "category": "prop",
    "aspect": 1.163,
    "viewBox": "0 0 107 92",
    "tags": [
      "iso",
      "nc",
      "cot",
      "chan",
      "xe",
      "via",
      "he",
      "bollards"
    ]
  },
  "iso_nc_xe_day_ban_hang": {
    "name": "Xe đẩy bán hàng mái bạt",
    "group": "Isometric · Ngoại cảnh",
    "groupKey": "iso_nc",
    "category": "prop",
    "aspect": 1.1353,
    "viewBox": "0 0 151 133",
    "tags": [
      "iso",
      "nc",
      "xe",
      "day",
      "ban",
      "hang",
      "rong",
      "street",
      "cart"
    ]
  },
  "iso_nc_du_che_nang": {
    "name": "Dù lớn che nắng vỉa hè",
    "group": "Isometric · Ngoại cảnh",
    "groupKey": "iso_nc",
    "category": "prop",
    "aspect": 0.9386,
    "viewBox": "0 0 107 114",
    "tags": [
      "iso",
      "nc",
      "du",
      "che",
      "nang",
      "o",
      "du",
      "quan",
      "cafe",
      "umbrella"
    ]
  },
  "iso_nc_bon_nuoc_inox": {
    "name": "Bồn chứa nước nóc nhà",
    "group": "Isometric · Ngoại cảnh",
    "groupKey": "iso_nc",
    "category": "prop",
    "aspect": 0.9196,
    "viewBox": "0 0 103 112",
    "tags": [
      "iso",
      "nc",
      "bon",
      "nuoc",
      "inox",
      "rooftop",
      "water",
      "tank"
    ]
  },
  "iso_pt_o_to_sedan": {
    "name": "Ô tô sedan isometric",
    "group": "Isometric · Phương tiện",
    "groupKey": "iso_pt",
    "category": "prop",
    "aspect": 1.3774,
    "viewBox": "0 0 146 106",
    "tags": [
      "iso",
      "pt",
      "o",
      "to",
      "xe",
      "hoi",
      "sedan",
      "car",
      "vehicle"
    ]
  },
  "iso_pt_o_to_ban_tai": {
    "name": "Xe bán tải (Pickup)",
    "group": "Isometric · Phương tiện",
    "groupKey": "iso_pt",
    "category": "prop",
    "aspect": 1.3942,
    "viewBox": "0 0 145 104",
    "tags": [
      "iso",
      "pt",
      "xe",
      "ban",
      "tai",
      "pickup",
      "truck",
      "vehicle"
    ]
  },
  "iso_pt_xe_tai_thung": {
    "name": "Xe tải giao hàng thùng kín",
    "group": "Isometric · Phương tiện",
    "groupKey": "iso_pt",
    "category": "prop",
    "aspect": 1.0821,
    "viewBox": "0 0 145 134",
    "tags": [
      "iso",
      "pt",
      "xe",
      "tai",
      "giao",
      "hang",
      "box",
      "truck",
      "delivery"
    ]
  },
  "iso_pt_xe_buyt": {
    "name": "Xe buýt đô thị dài",
    "group": "Isometric · Phương tiện",
    "groupKey": "iso_pt",
    "category": "prop",
    "aspect": 1.2093,
    "viewBox": "0 0 156 129",
    "tags": [
      "iso",
      "pt",
      "xe",
      "buyt",
      "bus",
      "public",
      "transit"
    ]
  },
  "iso_pt_xe_may": {
    "name": "Xe máy tay ga isometric",
    "group": "Isometric · Phương tiện",
    "groupKey": "iso_pt",
    "category": "prop",
    "aspect": 1.2391,
    "viewBox": "0 0 114 92",
    "tags": [
      "iso",
      "pt",
      "xe",
      "may",
      "tay",
      "ga",
      "scooter",
      "motorbike"
    ]
  },
  "iso_pt_xe_dap": {
    "name": "Xe đạp isometric",
    "group": "Isometric · Phương tiện",
    "groupKey": "iso_pt",
    "category": "prop",
    "aspect": 1.3125,
    "viewBox": "0 0 105 80",
    "tags": [
      "iso",
      "pt",
      "xe",
      "dap",
      "bicycle",
      "bike"
    ]
  },
  "iso_pt_tau_dien": {
    "name": "Toa tàu điện / Metro",
    "group": "Isometric · Phương tiện",
    "groupKey": "iso_pt",
    "category": "prop",
    "aspect": 1.2266,
    "viewBox": "0 0 157 128",
    "tags": [
      "iso",
      "pt",
      "tau",
      "dien",
      "metro",
      "train",
      "rail"
    ]
  },
  "iso_pt_thuyen_nho": {
    "name": "Thuyền / Ghe gỗ nhỏ",
    "group": "Isometric · Phương tiện",
    "groupKey": "iso_pt",
    "category": "prop",
    "aspect": 1.475,
    "viewBox": "0 0 118 80",
    "tags": [
      "iso",
      "pt",
      "thuyen",
      "ghe",
      "go",
      "small",
      "boat",
      "river"
    ]
  },
  "iso_tn_cay_tan_tron": {
    "name": "Cây bóng mát tán tròn",
    "group": "Isometric · Thiên nhiên & 3D",
    "groupKey": "iso_tn",
    "category": "prop",
    "aspect": 0.7803,
    "viewBox": "0 0 103 132",
    "tags": [
      "iso",
      "tn",
      "cay",
      "tan",
      "tron",
      "tree",
      "foliage"
    ]
  },
  "iso_tn_cay_thong": {
    "name": "Cây thông 3 tầng",
    "group": "Isometric · Thiên nhiên & 3D",
    "groupKey": "iso_tn",
    "category": "prop",
    "aspect": 0.7323,
    "viewBox": "0 0 93 127",
    "tags": [
      "iso",
      "tn",
      "cay",
      "thong",
      "pine",
      "tree",
      "evergreen"
    ]
  },
  "iso_tn_cay_bui_hoa": {
    "name": "Bụi cây cắt tỉa (Hedge)",
    "group": "Isometric · Thiên nhiên & 3D",
    "groupKey": "iso_tn",
    "category": "prop",
    "aspect": 1.283,
    "viewBox": "0 0 136 106",
    "tags": [
      "iso",
      "tn",
      "bui",
      "cay",
      "hang",
      "rao",
      "hedge",
      "bush"
    ]
  },
  "iso_tn_khom_cay_chau": {
    "name": "Bồn cây vỉa hè chữ nhật",
    "group": "Isometric · Thiên nhiên & 3D",
    "groupKey": "iso_tn",
    "category": "prop",
    "aspect": 1.3048,
    "viewBox": "0 0 137 105",
    "tags": [
      "iso",
      "tn",
      "bon",
      "cay",
      "via",
      "he",
      "planter",
      "box"
    ]
  },
  "iso_tn_tang_da_lon": {
    "name": "Khối tảng đá góc cạnh",
    "group": "Isometric · Thiên nhiên & 3D",
    "groupKey": "iso_tn",
    "category": "prop",
    "aspect": 1.375,
    "viewBox": "0 0 121 88",
    "tags": [
      "iso",
      "tn",
      "tang",
      "da",
      "lon",
      "rock",
      "boulder",
      "stone"
    ]
  },
  "iso_tn_nuong_lua_bac_thang": {
    "name": "Đồi bậc thang 3 cấp",
    "group": "Isometric · Thiên nhiên & 3D",
    "groupKey": "iso_tn",
    "category": "prop",
    "aspect": 1.5781,
    "viewBox": "0 0 202 128",
    "tags": [
      "iso",
      "tn",
      "doi",
      "bac",
      "thang",
      "terraced",
      "hill",
      "terrain"
    ]
  },
  "iso_tn_ao_nuoc_tron": {
    "name": "Ao nước nhỏ & lá sen",
    "group": "Isometric · Thiên nhiên & 3D",
    "groupKey": "iso_tn",
    "category": "prop",
    "aspect": 1.6125,
    "viewBox": "0 0 129 80",
    "tags": [
      "iso",
      "tn",
      "ao",
      "nuoc",
      "tron",
      "cong",
      "vien",
      "pond"
    ]
  },
  "iso_tn_leu_cam_trai": {
    "name": "Lều chữ A dã ngoại",
    "group": "Isometric · Thiên nhiên & 3D",
    "groupKey": "iso_tn",
    "category": "prop",
    "aspect": 1.3419,
    "viewBox": "0 0 157 117",
    "tags": [
      "iso",
      "tn",
      "leu",
      "cam",
      "trai",
      "da",
      "ngoai",
      "tent",
      "camp"
    ]
  },
  "iso_tn_khoi_lap_phuong": {
    "name": "Khối lập phương 3D (Blockout)",
    "group": "Isometric · Thiên nhiên & 3D",
    "groupKey": "iso_tn",
    "category": "prop",
    "aspect": 1.0867,
    "viewBox": "0 0 163 150",
    "tags": [
      "iso",
      "tn",
      "khoi",
      "lap",
      "phuong",
      "3d",
      "cube",
      "primitive",
      "blockout"
    ]
  },
  "iso_tn_khoi_tru_tron": {
    "name": "Khối hình trụ 3D (Blockout)",
    "group": "Isometric · Thiên nhiên & 3D",
    "groupKey": "iso_tn",
    "category": "prop",
    "aspect": 0.7712,
    "viewBox": "0 0 91 118",
    "tags": [
      "iso",
      "tn",
      "khoi",
      "hinh",
      "tru",
      "3d",
      "cylinder",
      "primitive"
    ]
  },
  "iso_tn_khoi_kim_tu_thap": {
    "name": "Khối chóp 3D (Blockout)",
    "group": "Isometric · Thiên nhiên & 3D",
    "groupKey": "iso_tn",
    "category": "prop",
    "aspect": 1.3953,
    "viewBox": "0 0 180 129",
    "tags": [
      "iso",
      "tn",
      "khoi",
      "chop",
      "kim",
      "tu",
      "thap",
      "3d",
      "pyramid",
      "primitive"
    ]
  },
  "iso_tn_mui_ten_3d_phang": {
    "name": "Mũi tên chỉ hướng trên sàn",
    "group": "Isometric · Thiên nhiên & 3D",
    "groupKey": "iso_tn",
    "category": "prop",
    "aspect": 1.5119,
    "viewBox": "0 0 127 84",
    "tags": [
      "iso",
      "tn",
      "mui",
      "ten",
      "chi",
      "huong",
      "san",
      "isometric",
      "arrow"
    ]
  },
  "iso_kt_vong_tron_muc_tieu": {
    "name": "Vòng định vị mục tiêu",
    "group": "Isometric · Sơ đồ & Ký hiệu",
    "groupKey": "iso_kt",
    "category": "prop",
    "aspect": 1.5625,
    "viewBox": "0 0 125 80",
    "tags": [
      "iso",
      "kt",
      "vong",
      "tron",
      "dinh",
      "vi",
      "muc",
      "tieu",
      "target",
      "ring"
    ]
  },
  "iso_kt_khung_chon_o": {
    "name": "Khung chọn ô đất (nét đứt)",
    "group": "Isometric · Sơ đồ & Ký hiệu",
    "groupKey": "iso_kt",
    "category": "prop",
    "aspect": 1.75,
    "viewBox": "0 0 196 112",
    "tags": [
      "iso",
      "kt",
      "khung",
      "chon",
      "o",
      "highlight",
      "tile",
      "selection"
    ]
  },
  "iso_kt_ghim_vi_tri": {
    "name": "Ghim định vị 3D (Map Pin)",
    "group": "Isometric · Sơ đồ & Ký hiệu",
    "groupKey": "iso_kt",
    "category": "prop",
    "aspect": 0.6563,
    "viewBox": "0 0 84 128",
    "tags": [
      "iso",
      "kt",
      "ghim",
      "vi",
      "tri",
      "3d",
      "map",
      "pin",
      "marker"
    ]
  },
  "iso_kt_ma_nhan_vat_dung": {
    "name": "Ma-nơ-canh tỷ lệ (đứng)",
    "group": "Isometric · Sơ đồ & Ký hiệu",
    "groupKey": "iso_kt",
    "category": "prop",
    "aspect": 0.6504,
    "viewBox": "0 0 80 123",
    "tags": [
      "iso",
      "kt",
      "ma",
      "no",
      "canh",
      "ty",
      "le",
      "dung",
      "scale",
      "figure",
      "human"
    ]
  },
  "iso_kt_ma_nhan_vat_ngoi": {
    "name": "Ma-nơ-canh tỷ lệ (ngồi)",
    "group": "Isometric · Sơ đồ & Ký hiệu",
    "groupKey": "iso_kt",
    "category": "prop",
    "aspect": 0.7391,
    "viewBox": "0 0 85 115",
    "tags": [
      "iso",
      "kt",
      "ma",
      "no",
      "canh",
      "ty",
      "le",
      "ngoi",
      "sitting",
      "scale",
      "figure"
    ]
  },
  "iso_kt_bang_thong_tin_noi": {
    "name": "Ghi chú nổi có neo sàn",
    "group": "Isometric · Sơ đồ & Ký hiệu",
    "groupKey": "iso_kt",
    "category": "prop",
    "aspect": 1.1406,
    "viewBox": "0 0 146 128",
    "tags": [
      "iso",
      "kt",
      "bang",
      "thong",
      "tin",
      "noi",
      "callout",
      "annotation",
      "pin"
    ]
  },
  "iso_kt_cua_hang_mini_mart": {
    "name": "Cửa hàng tiện lợi (Mini Mart)",
    "group": "Isometric · Sơ đồ & Ký hiệu",
    "groupKey": "iso_kt",
    "category": "prop",
    "aspect": 1.1644,
    "viewBox": "0 0 170 146",
    "tags": [
      "iso",
      "kt",
      "cua",
      "hang",
      "tien",
      "loi",
      "mini",
      "mart",
      "convenience",
      "store"
    ]
  },
  "iso_kt_duong_tau_ray": {
    "name": "Đoạn đường ray tàu hỏa",
    "group": "Isometric · Sơ đồ & Ký hiệu",
    "groupKey": "iso_kt",
    "category": "prop",
    "aspect": 1.6636,
    "viewBox": "0 0 178 107",
    "tags": [
      "iso",
      "kt",
      "duong",
      "tau",
      "ray",
      "rail",
      "track",
      "train"
    ]
  },
  "iso_vn_ban_nhua_via_he": {
    "name": "Bộ bàn ghế nhựa vỉa hè",
    "group": "Isometric · Đời sống VN",
    "groupKey": "iso_vn",
    "category": "prop",
    "aspect": 1.3958,
    "viewBox": "0 0 134 96",
    "tags": [
      "iso",
      "vn",
      "ban",
      "ghe",
      "nhua",
      "via",
      "he",
      "tra",
      "da",
      "quan",
      "coc"
    ]
  },
  "iso_vn_xe_banh_mi": {
    "name": "Xe bánh mì kính vỉa hè",
    "group": "Isometric · Đời sống VN",
    "groupKey": "iso_vn",
    "category": "prop",
    "aspect": 0.9357,
    "viewBox": "0 0 131 140",
    "tags": [
      "iso",
      "vn",
      "xe",
      "banh",
      "mi",
      "via",
      "he",
      "street",
      "food"
    ]
  },
  "iso_vn_quan_nuoc_mia": {
    "name": "Quầy nước mía giải khát",
    "group": "Isometric · Đời sống VN",
    "groupKey": "iso_vn",
    "category": "prop",
    "aspect": 0.942,
    "viewBox": "0 0 130 138",
    "tags": [
      "iso",
      "vn",
      "quay",
      "nuoc",
      "mia",
      "giai",
      "khat",
      "via",
      "he"
    ]
  },
  "iso_vn_chua_mot_cot_mini": {
    "name": "Đài mái cong truyền thống",
    "group": "Isometric · Đời sống VN",
    "groupKey": "iso_vn",
    "category": "prop",
    "aspect": 1.3237,
    "viewBox": "0 0 184 139",
    "tags": [
      "iso",
      "vn",
      "chua",
      "mot",
      "cot",
      "mai",
      "cong",
      "dinh",
      "den",
      "viet",
      "nam"
    ]
  },
  "iso_vn_nha_san_go": {
    "name": "Nhà sàn gỗ mái dốc",
    "group": "Isometric · Đời sống VN",
    "groupKey": "iso_vn",
    "category": "prop",
    "aspect": 1.2086,
    "viewBox": "0 0 197 163",
    "tags": [
      "iso",
      "vn",
      "nha",
      "san",
      "go",
      "mai",
      "doc",
      "tay",
      "nguyen",
      "viet",
      "nam"
    ]
  },
  "iso_vn_cot_co_to_quoc": {
    "name": "Cột cờ bục đá sân trường",
    "group": "Isometric · Đời sống VN",
    "groupKey": "iso_vn",
    "category": "prop",
    "aspect": 0.8269,
    "viewBox": "0 0 129 156",
    "tags": [
      "iso",
      "vn",
      "cot",
      "co",
      "buc",
      "da",
      "san",
      "truong",
      "flagpole"
    ]
  },
  "iso_vn_bang_hieu_pho": {
    "name": "Trụ biển chỉ đường phố",
    "group": "Isometric · Đời sống VN",
    "groupKey": "iso_vn",
    "category": "prop",
    "aspect": 1.1321,
    "viewBox": "0 0 120 106",
    "tags": [
      "iso",
      "vn",
      "bang",
      "hieu",
      "chi",
      "duong",
      "street",
      "sign"
    ]
  },
  "iso_vn_chau_hoa_tet": {
    "name": "Chậu cây cảnh / Hoa dáng tròn",
    "group": "Isometric · Đời sống VN",
    "groupKey": "iso_vn",
    "category": "prop",
    "aspect": 0.7759,
    "viewBox": "0 0 90 116",
    "tags": [
      "iso",
      "vn",
      "chau",
      "hoa",
      "tet",
      "bonsai",
      "cay",
      "canh",
      "gốm"
    ]
  },
  "iso_vn_binh_tra_am_chen": {
    "name": "Khay trà & Ấm chén",
    "group": "Isometric · Đời sống VN",
    "groupKey": "iso_vn",
    "category": "prop",
    "aspect": 1.5957,
    "viewBox": "0 0 150 94",
    "tags": [
      "iso",
      "vn",
      "khay",
      "tra",
      "am",
      "chen",
      "tea",
      "tray"
    ]
  },
  "iso_vn_thap_nuoc_cu": {
    "name": "Tháp nước bê tông",
    "group": "Isometric · Đời sống VN",
    "groupKey": "iso_vn",
    "category": "prop",
    "aspect": 0.7032,
    "viewBox": "0 0 109 155",
    "tags": [
      "iso",
      "vn",
      "thap",
      "nuoc",
      "be",
      "tong",
      "water",
      "tower"
    ]
  },
  "iso_st_den_softbox": {
    "name": "Đèn Softbox quay phim",
    "group": "Isometric · Studio & Giải trí",
    "groupKey": "iso_st",
    "category": "prop",
    "aspect": 0.6269,
    "viewBox": "0 0 84 134",
    "tags": [
      "iso",
      "st",
      "den",
      "softbox",
      "quay",
      "phim",
      "studio",
      "lighting"
    ]
  },
  "iso_st_may_quay_tripod": {
    "name": "Máy quay phim & Chân tripod",
    "group": "Isometric · Studio & Giải trí",
    "groupKey": "iso_st",
    "category": "prop",
    "aspect": 0.7925,
    "viewBox": "0 0 84 106",
    "tags": [
      "iso",
      "st",
      "may",
      "quay",
      "phim",
      "camera",
      "tripod",
      "studio"
    ]
  },
  "iso_st_man_phong_xanh": {
    "name": "Phông nền chụp ảnh cuộn",
    "group": "Isometric · Studio & Giải trí",
    "groupKey": "iso_st",
    "category": "prop",
    "aspect": 0.9932,
    "viewBox": "0 0 147 148",
    "tags": [
      "iso",
      "st",
      "man",
      "phong",
      "xanh",
      "chup",
      "anh",
      "studio",
      "backdrop"
    ]
  },
  "iso_st_ban_mixing_audio": {
    "name": "Bàn mixer âm thanh / DJ",
    "group": "Isometric · Studio & Giải trí",
    "groupKey": "iso_st",
    "category": "prop",
    "aspect": 1.2719,
    "viewBox": "0 0 145 114",
    "tags": [
      "iso",
      "st",
      "ban",
      "mixing",
      "audio",
      "dj",
      "studio",
      "am",
      "thanh"
    ]
  },
  "iso_st_dan_guitar_stand": {
    "name": "Loa đứng sân khấu (PA Speaker)",
    "group": "Isometric · Studio & Giải trí",
    "groupKey": "iso_st",
    "category": "prop",
    "aspect": 0.7886,
    "viewBox": "0 0 97 123",
    "tags": [
      "iso",
      "st",
      "loa",
      "dung",
      "san",
      "khau",
      "am",
      "thanh",
      "speaker"
    ]
  },
  "iso_st_ban_billiards": {
    "name": "Bàn bi-a giải trí",
    "group": "Isometric · Studio & Giải trí",
    "groupKey": "iso_st",
    "category": "prop",
    "aspect": 1.3697,
    "viewBox": "0 0 163 119",
    "tags": [
      "iso",
      "st",
      "ban",
      "bi",
      "a",
      "giai",
      "tri",
      "billiard",
      "pool",
      "table"
    ]
  },
  "iso_st_may_game_arcade": {
    "name": "Máy game thùng (Arcade)",
    "group": "Isometric · Studio & Giải trí",
    "groupKey": "iso_st",
    "category": "prop",
    "aspect": 0.8531,
    "viewBox": "0 0 122 143",
    "tags": [
      "iso",
      "st",
      "may",
      "game",
      "thung",
      "arcade",
      "cabinet"
    ]
  },
  "iso_st_san_khau_mini": {
    "name": "Bục sân khấu & Micro",
    "group": "Isometric · Studio & Giải trí",
    "groupKey": "iso_st",
    "category": "prop",
    "aspect": 1.5431,
    "viewBox": "0 0 179 116",
    "tags": [
      "iso",
      "st",
      "buc",
      "san",
      "khau",
      "mini",
      "micro",
      "stage"
    ]
  },
  "iso_st_kinh_hien_vi_ban": {
    "name": "Bàn thí nghiệm & Lọ thủy tinh",
    "group": "Isometric · Studio & Giải trí",
    "groupKey": "iso_st",
    "category": "prop",
    "aspect": 1.2759,
    "viewBox": "0 0 148 116",
    "tags": [
      "iso",
      "st",
      "ban",
      "thi",
      "nghiem",
      "hoa",
      "hoc",
      "lab",
      "table"
    ]
  },
  "iso_st_ke_trong_phim": {
    "name": "Hộp dụng cụ & Đạo cụ quay",
    "group": "Isometric · Studio & Giải trí",
    "groupKey": "iso_st",
    "category": "prop",
    "aspect": 1.1983,
    "viewBox": "0 0 139 116",
    "tags": [
      "iso",
      "st",
      "hop",
      "dung",
      "cu",
      "dao",
      "cu",
      "flight",
      "case"
    ]
  },
  "iso_ct_can_cau_thap": {
    "name": "Cần cẩu tháp công trường",
    "group": "Isometric · Công trường & Kho vận",
    "groupKey": "iso_ct",
    "category": "prop",
    "aspect": 0.9524,
    "viewBox": "0 0 140 147",
    "tags": [
      "iso",
      "ct",
      "can",
      "cau",
      "thap",
      "cong",
      "truong",
      "crane"
    ]
  },
  "iso_ct_rao_chan_thi_cong": {
    "name": "Rào chắn sọc công trường",
    "group": "Isometric · Công trường & Kho vận",
    "groupKey": "iso_ct",
    "category": "prop",
    "aspect": 1.1584,
    "viewBox": "0 0 117 101",
    "tags": [
      "iso",
      "ct",
      "rao",
      "chan",
      "thi",
      "cong",
      "barrier"
    ]
  },
  "iso_ct_coc_tieu_giao_thong": {
    "name": "Bộ 3 cọc tiêu giao thông",
    "group": "Isometric · Công trường & Kho vận",
    "groupKey": "iso_ct",
    "category": "prop",
    "aspect": 1.427,
    "viewBox": "0 0 127 89",
    "tags": [
      "iso",
      "ct",
      "coc",
      "tieu",
      "non",
      "giao",
      "thong",
      "traffic",
      "cone"
    ]
  },
  "iso_ct_may_xuc_mini": {
    "name": "Xe xúc đất mini",
    "group": "Isometric · Công trường & Kho vận",
    "groupKey": "iso_ct",
    "category": "prop",
    "aspect": 1.3063,
    "viewBox": "0 0 145 111",
    "tags": [
      "iso",
      "ct",
      "may",
      "xuc",
      "dat",
      "mini",
      "excavator"
    ]
  },
  "iso_ct_xe_nang_hang": {
    "name": "Xe nâng hàng kho (Forklift)",
    "group": "Isometric · Công trường & Kho vận",
    "groupKey": "iso_ct",
    "category": "prop",
    "aspect": 1.1565,
    "viewBox": "0 0 133 115",
    "tags": [
      "iso",
      "ct",
      "xe",
      "nang",
      "hang",
      "forklift",
      "warehouse"
    ]
  },
  "iso_ct_container_van_tai": {
    "name": "Container vận tải biển",
    "group": "Isometric · Công trường & Kho vận",
    "groupKey": "iso_ct",
    "category": "prop",
    "aspect": 1.2077,
    "viewBox": "0 0 157 130",
    "tags": [
      "iso",
      "ct",
      "container",
      "van",
      "tai",
      "kho",
      "bai",
      "shipping"
    ]
  },
  "iso_ct_ong_cong_betong": {
    "name": "Cống bê tông xếp chồng",
    "group": "Isometric · Công trường & Kho vận",
    "groupKey": "iso_ct",
    "category": "prop",
    "aspect": 1.3661,
    "viewBox": "0 0 153 112",
    "tags": [
      "iso",
      "ct",
      "ong",
      "cong",
      "be",
      "tong",
      "concrete",
      "pipe"
    ]
  },
  "iso_ct_bon_chua_xang": {
    "name": "Bồn chứa trụ công nghiệp",
    "group": "Isometric · Công trường & Kho vận",
    "groupKey": "iso_ct",
    "category": "prop",
    "aspect": 0.7761,
    "viewBox": "0 0 104 134",
    "tags": [
      "iso",
      "ct",
      "bon",
      "chua",
      "xang",
      "cong",
      "nghiep",
      "tank",
      "silo"
    ]
  },
  "iso_ct_thung_phuy_sat": {
    "name": "Cụm 3 thùng phuy sắt",
    "group": "Isometric · Công trường & Kho vận",
    "groupKey": "iso_ct",
    "category": "prop",
    "aspect": 1.0108,
    "viewBox": "0 0 94 93",
    "tags": [
      "iso",
      "ct",
      "thung",
      "phuy",
      "sat",
      "barrel",
      "drum",
      "industrial"
    ]
  },
  "iso_ct_tam_pin_mat_troi": {
    "name": "Tấm pin năng lượng mặt trời",
    "group": "Isometric · Công trường & Kho vận",
    "groupKey": "iso_ct",
    "category": "prop",
    "aspect": 1.3786,
    "viewBox": "0 0 142 103",
    "tags": [
      "iso",
      "ct",
      "tam",
      "pin",
      "mat",
      "troi",
      "solar",
      "panel",
      "green",
      "energy"
    ]
  },
  "iso_kh_cau_thang_chu_l": {
    "name": "Cầu thang chữ L chiếu nghỉ",
    "group": "Isometric · Kiến trúc nâng cao",
    "groupKey": "iso_kh",
    "category": "prop",
    "aspect": 1.6495,
    "viewBox": "0 0 160 97",
    "tags": [
      "iso",
      "kh",
      "cau",
      "thang",
      "chu",
      "l",
      "chieu",
      "nghi",
      "stairs"
    ]
  },
  "iso_kh_san_nang_deck": {
    "name": "Sàn gỗ nâng cấp (Deck)",
    "group": "Isometric · Kiến trúc nâng cao",
    "groupKey": "iso_kh",
    "category": "prop",
    "aspect": 1.5948,
    "viewBox": "0 0 185 116",
    "tags": [
      "iso",
      "kh",
      "san",
      "nang",
      "deck",
      "wood",
      "terrace"
    ]
  },
  "iso_kh_cua_kinh_luot": {
    "name": "Cửa kính lùa đôi",
    "group": "Isometric · Kiến trúc nâng cao",
    "groupKey": "iso_kh",
    "category": "prop",
    "aspect": 0.9328,
    "viewBox": "0 0 125 134",
    "tags": [
      "iso",
      "kh",
      "cua",
      "kinh",
      "lua",
      "doi",
      "sliding",
      "glass",
      "door"
    ]
  },
  "iso_kh_vach_ngan_van_phong": {
    "name": "Vách ngăn bàn văn phòng",
    "group": "Isometric · Kiến trúc nâng cao",
    "groupKey": "iso_kh",
    "category": "prop",
    "aspect": 1.5273,
    "viewBox": "0 0 168 110",
    "tags": [
      "iso",
      "kh",
      "vach",
      "ngan",
      "van",
      "phong",
      "cubicle",
      "partition"
    ]
  },
  "iso_kh_cua_so_vom": {
    "name": "Tường cửa sổ vòm cổ điển",
    "group": "Isometric · Kiến trúc nâng cao",
    "groupKey": "iso_kh",
    "category": "prop",
    "aspect": 0.8451,
    "viewBox": "0 0 120 142",
    "tags": [
      "iso",
      "kh",
      "cua",
      "so",
      "vom",
      "arch",
      "window",
      "wall"
    ]
  },
  "iso_kh_cot_tru_co_dien": {
    "name": "Cột trụ cổ điển đế vuông",
    "group": "Isometric · Kiến trúc nâng cao",
    "groupKey": "iso_kh",
    "category": "prop",
    "aspect": 0.7619,
    "viewBox": "0 0 112 147",
    "tags": [
      "iso",
      "kh",
      "cot",
      "tru",
      "co",
      "dien",
      "pillar",
      "column"
    ]
  },
  "iso_kh_khung_lan_can_goc": {
    "name": "Lan can ban công góc L",
    "group": "Isometric · Kiến trúc nâng cao",
    "groupKey": "iso_kh",
    "category": "prop",
    "aspect": 1.625,
    "viewBox": "0 0 169 104",
    "tags": [
      "iso",
      "kh",
      "khung",
      "lan",
      "can",
      "goc",
      "l",
      "balcony",
      "railing"
    ]
  },
  "iso_kh_mai_hien_kinh": {
    "name": "Mái hiên che mưa gắn tường",
    "group": "Isometric · Kiến trúc nâng cao",
    "groupKey": "iso_kh",
    "category": "prop",
    "aspect": 1.1641,
    "viewBox": "0 0 149 128",
    "tags": [
      "iso",
      "kh",
      "mai",
      "hien",
      "kinh",
      "canopy",
      "awning"
    ]
  },
  "iso_kh_bo_san_gach_2_tang": {
    "name": "Bệ podium trưng bày 2 tầng",
    "group": "Isometric · Kiến trúc nâng cao",
    "groupKey": "iso_kh",
    "category": "prop",
    "aspect": 1.5798,
    "viewBox": "0 0 188 119",
    "tags": [
      "iso",
      "kh",
      "be",
      "podium",
      "trung",
      "bay",
      "2",
      "tang",
      "display",
      "stage"
    ]
  },
  "iso_kh_khung_nen_cube_cat": {
    "name": "Khung hộp trưng bày sản phẩm",
    "group": "Isometric · Kiến trúc nâng cao",
    "groupKey": "iso_kh",
    "category": "prop",
    "aspect": 1.2344,
    "viewBox": "0 0 158 128",
    "tags": [
      "iso",
      "kh",
      "khung",
      "hop",
      "trung",
      "bay",
      "showcase",
      "pedestal"
    ]
  },
  "iso_yt_giuong_benh": {
    "name": "Giường bệnh viện & Truyền dịch",
    "group": "Isometric · Y tế & Thể thao",
    "groupKey": "iso_yt",
    "category": "prop",
    "aspect": 1.0352,
    "viewBox": "0 0 147 142",
    "tags": [
      "iso",
      "yt",
      "giuong",
      "benh",
      "vien",
      "hospital",
      "bed",
      "iv",
      "stand"
    ]
  },
  "iso_yt_xe_lan": {
    "name": "Xe lăn y tế",
    "group": "Isometric · Y tế & Thể thao",
    "groupKey": "iso_yt",
    "category": "prop",
    "aspect": 1.0926,
    "viewBox": "0 0 118 108",
    "tags": [
      "iso",
      "yt",
      "xe",
      "lan",
      "y",
      "te",
      "benh",
      "vien",
      "wheelchair"
    ]
  },
  "iso_yt_tu_thuoc": {
    "name": "Tủ thuốc y tế chữ thập",
    "group": "Isometric · Y tế & Thể thao",
    "groupKey": "iso_yt",
    "category": "prop",
    "aspect": 0.8456,
    "viewBox": "0 0 126 149",
    "tags": [
      "iso",
      "yt",
      "tu",
      "thuoc",
      "y",
      "te",
      "benh",
      "vien",
      "medicine",
      "cabinet"
    ]
  },
  "iso_yt_ghe_nha_khoa": {
    "name": "Ghế khám phòng mạch",
    "group": "Isometric · Y tế & Thể thao",
    "groupKey": "iso_yt",
    "category": "prop",
    "aspect": 1.1538,
    "viewBox": "0 0 120 104",
    "tags": [
      "iso",
      "yt",
      "ghe",
      "kham",
      "phong",
      "mach",
      "nha",
      "khoa",
      "clinic",
      "chair"
    ]
  },
  "iso_yt_ban_giao_vien": {
    "name": "Bục giảng & Bàn giáo viên",
    "group": "Isometric · Y tế & Thể thao",
    "groupKey": "iso_yt",
    "category": "prop",
    "aspect": 1.3071,
    "viewBox": "0 0 166 127",
    "tags": [
      "iso",
      "yt",
      "ban",
      "giao",
      "vien",
      "buc",
      "giang",
      "classroom",
      "teacher",
      "desk"
    ]
  },
  "iso_yt_gia_thi_nghiem": {
    "name": "Bàn đọc thư viện 2 mặt",
    "group": "Isometric · Y tế & Thể thao",
    "groupKey": "iso_yt",
    "category": "prop",
    "aspect": 1.3629,
    "viewBox": "0 0 169 124",
    "tags": [
      "iso",
      "yt",
      "ban",
      "doc",
      "thu",
      "vien",
      "library",
      "table",
      "lamp"
    ]
  },
  "iso_yt_cot_bong_ro": {
    "name": "Trụ bảng rổ sân trường",
    "group": "Isometric · Y tế & Thể thao",
    "groupKey": "iso_yt",
    "category": "prop",
    "aspect": 0.7752,
    "viewBox": "0 0 100 129",
    "tags": [
      "iso",
      "yt",
      "cot",
      "bong",
      "ro",
      "the",
      "thao",
      "basketball",
      "hoop"
    ]
  },
  "iso_yt_khung_thanh_bong": {
    "name": "Khung thành bóng đá mini",
    "group": "Isometric · Y tế & Thể thao",
    "groupKey": "iso_yt",
    "category": "prop",
    "aspect": 1.1404,
    "viewBox": "0 0 130 114",
    "tags": [
      "iso",
      "yt",
      "khung",
      "thanh",
      "bong",
      "da",
      "the",
      "thao",
      "soccer",
      "goal"
    ]
  },
  "iso_yt_may_chay_bo": {
    "name": "Máy chạy bộ phòng gym",
    "group": "Isometric · Y tế & Thể thao",
    "groupKey": "iso_yt",
    "category": "prop",
    "aspect": 1.4516,
    "viewBox": "0 0 135 93",
    "tags": [
      "iso",
      "yt",
      "may",
      "chay",
      "bo",
      "gym",
      "treadmill",
      "fitness"
    ]
  },
  "iso_yt_ghe_ta_gym": {
    "name": "Ghế đẩy tạ & Thanh tạ",
    "group": "Isometric · Y tế & Thể thao",
    "groupKey": "iso_yt",
    "category": "prop",
    "aspect": 1.2857,
    "viewBox": "0 0 126 98",
    "tags": [
      "iso",
      "yt",
      "ghe",
      "day",
      "ta",
      "gym",
      "bench",
      "press"
    ]
  },
  "iso_yt_ban_bong_ban": {
    "name": "Bàn bóng bàn có lưới",
    "group": "Isometric · Y tế & Thể thao",
    "groupKey": "iso_yt",
    "category": "prop",
    "aspect": 1.4386,
    "viewBox": "0 0 164 114",
    "tags": [
      "iso",
      "yt",
      "ban",
      "bong",
      "ban",
      "the",
      "thao",
      "ping",
      "pong",
      "table"
    ]
  },
  "iso_yt_cup_vinh_danh": {
    "name": "Bục trao giải 1–2–3",
    "group": "Isometric · Y tế & Thể thao",
    "groupKey": "iso_yt",
    "category": "prop",
    "aspect": 1.3667,
    "viewBox": "0 0 164 120",
    "tags": [
      "iso",
      "yt",
      "buc",
      "trao",
      "giai",
      "podium",
      "winners",
      "123"
    ]
  },
  "iso_ch_ke_sieu_thi": {
    "name": "Kệ hàng siêu thị 2 mặt",
    "group": "Isometric · Cửa hàng & Siêu thị",
    "groupKey": "iso_ch",
    "category": "prop",
    "aspect": 1.127,
    "viewBox": "0 0 142 126",
    "tags": [
      "iso",
      "ch",
      "ke",
      "hang",
      "sieu",
      "thi",
      "gondola",
      "supermarket",
      "shelf"
    ]
  },
  "iso_ch_tu_mat_nuoc": {
    "name": "Tủ mát cửa kính bán nước",
    "group": "Isometric · Cửa hàng & Siêu thị",
    "groupKey": "iso_ch",
    "category": "prop",
    "aspect": 0.8582,
    "viewBox": "0 0 121 141",
    "tags": [
      "iso",
      "ch",
      "tu",
      "mat",
      "cua",
      "kinh",
      "sieu",
      "thi",
      "drink",
      "cooler"
    ]
  },
  "iso_ch_tu_banh_kem": {
    "name": "Tủ kính bánh ngọt cafe",
    "group": "Isometric · Cửa hàng & Siêu thị",
    "groupKey": "iso_ch",
    "category": "prop",
    "aspect": 1.2478,
    "viewBox": "0 0 141 113",
    "tags": [
      "iso",
      "ch",
      "tu",
      "kinh",
      "banh",
      "ngot",
      "cafe",
      "bakery",
      "display"
    ]
  },
  "iso_ch_xe_day_sieu_thi": {
    "name": "Xe đẩy siêu thị",
    "group": "Isometric · Cửa hàng & Siêu thị",
    "groupKey": "iso_ch",
    "category": "prop",
    "aspect": 1.1038,
    "viewBox": "0 0 117 106",
    "tags": [
      "iso",
      "ch",
      "xe",
      "day",
      "sieu",
      "thi",
      "shopping",
      "cart"
    ]
  },
  "iso_ch_quay_tinh_tien": {
    "name": "Quầy thu ngân băng chuyền",
    "group": "Isometric · Cửa hàng & Siêu thị",
    "groupKey": "iso_ch",
    "category": "prop",
    "aspect": 1.2566,
    "viewBox": "0 0 142 113",
    "tags": [
      "iso",
      "ch",
      "quay",
      "thu",
      "ngan",
      "bang",
      "chuyen",
      "checkout"
    ]
  },
  "iso_ch_gia_treo_quan_ao": {
    "name": "Giá treo quần áo shop",
    "group": "Isometric · Cửa hàng & Siêu thị",
    "groupKey": "iso_ch",
    "category": "prop",
    "aspect": 0.8803,
    "viewBox": "0 0 103 117",
    "tags": [
      "iso",
      "ch",
      "gia",
      "treo",
      "quan",
      "ao",
      "shop",
      "thoi",
      "trang",
      "rack"
    ]
  },
  "iso_ch_ma_no_canh_shop": {
    "name": "Bục ma-nơ-canh trưng bày",
    "group": "Isometric · Cửa hàng & Siêu thị",
    "groupKey": "iso_ch",
    "category": "prop",
    "aspect": 1.0526,
    "viewBox": "0 0 120 114",
    "tags": [
      "iso",
      "ch",
      "ma",
      "no",
      "canh",
      "shop",
      "thoi",
      "trang",
      "mannequin"
    ]
  },
  "iso_ch_ke_giay_dep": {
    "name": "Kệ trưng bày giày dép",
    "group": "Isometric · Cửa hàng & Siêu thị",
    "groupKey": "iso_ch",
    "category": "prop",
    "aspect": 1.0833,
    "viewBox": "0 0 130 120",
    "tags": [
      "iso",
      "ch",
      "ke",
      "giay",
      "dep",
      "shop",
      "shoe",
      "display"
    ]
  },
  "iso_ch_may_pha_ca_phe": {
    "name": "Máy pha cà phê Espresso",
    "group": "Isometric · Cửa hàng & Siêu thị",
    "groupKey": "iso_ch",
    "category": "prop",
    "aspect": 1.1966,
    "viewBox": "0 0 140 117",
    "tags": [
      "iso",
      "ch",
      "may",
      "pha",
      "ca",
      "phe",
      "espresso",
      "coffee",
      "machine"
    ]
  },
  "iso_ch_may_tinh_tien_pos": {
    "name": "Máy POS bán hàng & Két tiền",
    "group": "Isometric · Cửa hàng & Siêu thị",
    "groupKey": "iso_ch",
    "category": "prop",
    "aspect": 1.1792,
    "viewBox": "0 0 125 106",
    "tags": [
      "iso",
      "ch",
      "may",
      "tinh",
      "tien",
      "pos",
      "ket",
      "tien",
      "cash",
      "register"
    ]
  },
  "iso_ch_thung_kem_tu_dong": {
    "name": "Tủ kem nằm ngang mặt kính",
    "group": "Isometric · Cửa hàng & Siêu thị",
    "groupKey": "iso_ch",
    "category": "prop",
    "aspect": 1.2566,
    "viewBox": "0 0 142 113",
    "tags": [
      "iso",
      "ch",
      "tu",
      "kem",
      "nam",
      "ngang",
      "ice",
      "cream",
      "freezer"
    ]
  },
  "iso_ch_bang_menu_chu_a": {
    "name": "Bảng menu chữ A đặt cửa",
    "group": "Isometric · Cửa hàng & Siêu thị",
    "groupKey": "iso_ch",
    "category": "prop",
    "aspect": 1.0103,
    "viewBox": "0 0 98 97",
    "tags": [
      "iso",
      "ch",
      "bang",
      "menu",
      "chu",
      "a",
      "sidewalk",
      "signboard"
    ]
  },
  "iso_gd_bon_cau": {
    "name": "Bồn cầu sứ nhà vệ sinh",
    "group": "Isometric · Gia dụng & WC",
    "groupKey": "iso_gd",
    "category": "prop",
    "aspect": 0.9065,
    "viewBox": "0 0 97 107",
    "tags": [
      "iso",
      "gd",
      "bon",
      "cau",
      "nha",
      "ve",
      "sinh",
      "wc",
      "toilet"
    ]
  },
  "iso_gd_lavabo_guong": {
    "name": "Lavabo rửa mặt & Gương",
    "group": "Isometric · Gia dụng & WC",
    "groupKey": "iso_gd",
    "category": "prop",
    "aspect": 0.7926,
    "viewBox": "0 0 107 135",
    "tags": [
      "iso",
      "gd",
      "lavabo",
      "rua",
      "mat",
      "guong",
      "nha",
      "ve",
      "sinh",
      "sink",
      "mirror"
    ]
  },
  "iso_gd_voi_sen_tam": {
    "name": "Khoang tắm đứng kính",
    "group": "Isometric · Gia dụng & WC",
    "groupKey": "iso_gd",
    "category": "prop",
    "aspect": 0.9536,
    "viewBox": "0 0 144 151",
    "tags": [
      "iso",
      "gd",
      "voi",
      "sen",
      "tam",
      "dung",
      "shower",
      "cabin"
    ]
  },
  "iso_gd_dieu_hoa_treo": {
    "name": "Máy điều hòa gắn tường",
    "group": "Isometric · Gia dụng & WC",
    "groupKey": "iso_gd",
    "category": "prop",
    "aspect": 1.3333,
    "viewBox": "0 0 128 96",
    "tags": [
      "iso",
      "gd",
      "may",
      "lanh",
      "dieu",
      "hoa",
      "gan",
      "tuong",
      "ac",
      "unit"
    ]
  },
  "iso_gd_cuc_nong_dieu_hoa": {
    "name": "Cục nóng điều hòa ban công",
    "group": "Isometric · Gia dụng & WC",
    "groupKey": "iso_gd",
    "category": "prop",
    "aspect": 1.1481,
    "viewBox": "0 0 124 108",
    "tags": [
      "iso",
      "gd",
      "cuc",
      "nong",
      "dieu",
      "hoa",
      "ac",
      "condenser"
    ]
  },
  "iso_gd_quat_dung": {
    "name": "Quạt cây đứng",
    "group": "Isometric · Gia dụng & WC",
    "groupKey": "iso_gd",
    "category": "prop",
    "aspect": 0.6504,
    "viewBox": "0 0 80 123",
    "tags": [
      "iso",
      "gd",
      "quat",
      "cay",
      "dung",
      "fan",
      "standing"
    ]
  },
  "iso_gd_tivi_treo_tuong": {
    "name": "Tivi treo tường mỏng",
    "group": "Isometric · Gia dụng & WC",
    "groupKey": "iso_gd",
    "category": "prop",
    "aspect": 1.055,
    "viewBox": "0 0 115 109",
    "tags": [
      "iso",
      "gd",
      "tivi",
      "treo",
      "tuong",
      "wall",
      "tv",
      "flat",
      "screen"
    ]
  },
  "iso_gd_ke_giay_dep": {
    "name": "Tủ giày lối vào nhà",
    "group": "Isometric · Gia dụng & WC",
    "groupKey": "iso_gd",
    "category": "prop",
    "aspect": 1.1304,
    "viewBox": "0 0 130 115",
    "tags": [
      "iso",
      "gd",
      "tu",
      "giay",
      "loi",
      "vao",
      "shoe",
      "cabinet"
    ]
  },
  "iso_gd_gia_phoi_do": {
    "name": "Giá phơi quần áo ban công",
    "group": "Isometric · Gia dụng & WC",
    "groupKey": "iso_gd",
    "category": "prop",
    "aspect": 1.1273,
    "viewBox": "0 0 124 110",
    "tags": [
      "iso",
      "gd",
      "gia",
      "phoi",
      "quan",
      "ao",
      "ban",
      "cong",
      "drying",
      "rack"
    ]
  },
  "iso_gd_noi_com_bep_mini": {
    "name": "Bếp gas mini & Nồi nấu",
    "group": "Isometric · Gia dụng & WC",
    "groupKey": "iso_gd",
    "category": "prop",
    "aspect": 1.5281,
    "viewBox": "0 0 136 89",
    "tags": [
      "iso",
      "gd",
      "bep",
      "gas",
      "mini",
      "noi",
      "nau",
      "stove",
      "pot"
    ]
  },
  "iso_gd_lo_vi_song": {
    "name": "Lò vi sóng đặt bàn",
    "group": "Isometric · Gia dụng & WC",
    "groupKey": "iso_gd",
    "category": "prop",
    "aspect": 1.2252,
    "viewBox": "0 0 136 111",
    "tags": [
      "iso",
      "gd",
      "lo",
      "vi",
      "song",
      "microwave",
      "kitchen"
    ]
  },
  "iso_gd_thung_nuoc_binh": {
    "name": "Cây nước nóng lạnh",
    "group": "Isometric · Gia dụng & WC",
    "groupKey": "iso_gd",
    "category": "prop",
    "aspect": 0.8,
    "viewBox": "0 0 100 125",
    "tags": [
      "iso",
      "gd",
      "cay",
      "nuoc",
      "nong",
      "lanh",
      "van",
      "phong",
      "water",
      "dispenser"
    ]
  },
  "iso_cn_cum_server_3": {
    "name": "Cụm 3 tủ Server trung tâm",
    "group": "Isometric · Công nghệ & Sci-Fi",
    "groupKey": "iso_cn",
    "category": "prop",
    "aspect": 1.0268,
    "viewBox": "0 0 153 149",
    "tags": [
      "iso",
      "cn",
      "cum",
      "3",
      "tu",
      "server",
      "data",
      "center",
      "cloud"
    ]
  },
  "iso_cn_tram_sac_xe_dien": {
    "name": "Trụ sạc xe điện (EV)",
    "group": "Isometric · Công nghệ & Sci-Fi",
    "groupKey": "iso_cn",
    "category": "prop",
    "aspect": 0.8291,
    "viewBox": "0 0 97 117",
    "tags": [
      "iso",
      "cn",
      "tru",
      "sac",
      "xe",
      "dien",
      "ev",
      "charger",
      "station"
    ]
  },
  "iso_cn_tuabin_gio": {
    "name": "Cột tua-bin điện gió",
    "group": "Isometric · Công nghệ & Sci-Fi",
    "groupKey": "iso_cn",
    "category": "prop",
    "aspect": 0.7848,
    "viewBox": "0 0 124 158",
    "tags": [
      "iso",
      "cn",
      "tuabin",
      "dien",
      "gio",
      "nang",
      "luong",
      "sach",
      "wind",
      "turbine"
    ]
  },
  "iso_cn_tram_radar": {
    "name": "Chảo ăng-ten vệ tinh",
    "group": "Isometric · Công nghệ & Sci-Fi",
    "groupKey": "iso_cn",
    "category": "prop",
    "aspect": 0.8214,
    "viewBox": "0 0 115 140",
    "tags": [
      "iso",
      "cn",
      "chao",
      "ang",
      "ten",
      "ve",
      "tinh",
      "radar",
      "satellite",
      "dish"
    ]
  },
  "iso_cn_robot_canh_tay": {
    "name": "Cánh tay robot công nghiệp",
    "group": "Isometric · Công nghệ & Sci-Fi",
    "groupKey": "iso_cn",
    "category": "prop",
    "aspect": 0.9175,
    "viewBox": "0 0 89 97",
    "tags": [
      "iso",
      "cn",
      "canh",
      "tay",
      "robot",
      "cong",
      "nghiep",
      "robotic",
      "arm"
    ]
  },
  "iso_cn_bang_chuyen_thung": {
    "name": "Băng chuyền có thùng hàng",
    "group": "Isometric · Công nghệ & Sci-Fi",
    "groupKey": "iso_cn",
    "category": "prop",
    "aspect": 1.3534,
    "viewBox": "0 0 157 116",
    "tags": [
      "iso",
      "cn",
      "bang",
      "chuyen",
      "nha",
      "may",
      "conveyor",
      "belt"
    ]
  },
  "iso_cn_tram_phat_song": {
    "name": "Tháp phát sóng viễn thông",
    "group": "Isometric · Công nghệ & Sci-Fi",
    "groupKey": "iso_cn",
    "category": "prop",
    "aspect": 0.7706,
    "viewBox": "0 0 131 170",
    "tags": [
      "iso",
      "cn",
      "thap",
      "phat",
      "song",
      "vien",
      "thong",
      "telecom",
      "tower"
    ]
  },
  "iso_cn_drone_bay": {
    "name": "Drone giao hàng / quay phim",
    "group": "Isometric · Công nghệ & Sci-Fi",
    "groupKey": "iso_cn",
    "category": "prop",
    "aspect": 1.4472,
    "viewBox": "0 0 178 123",
    "tags": [
      "iso",
      "cn",
      "drone",
      "bay",
      "giao",
      "hang",
      "uav",
      "quadcopter"
    ]
  },
  "iso_cn_buong_thang_may": {
    "name": "Cửa thang máy 2 cánh",
    "group": "Isometric · Công nghệ & Sci-Fi",
    "groupKey": "iso_cn",
    "category": "prop",
    "aspect": 0.7877,
    "viewBox": "0 0 115 146",
    "tags": [
      "iso",
      "cn",
      "cua",
      "thang",
      "may",
      "chung",
      "cu",
      "van",
      "phong",
      "elevator"
    ]
  },
  "iso_cn_cong_an_ninh": {
    "name": "Barie kiểm soát ra vào",
    "group": "Isometric · Công nghệ & Sci-Fi",
    "groupKey": "iso_cn",
    "category": "prop",
    "aspect": 1.4674,
    "viewBox": "0 0 135 92",
    "tags": [
      "iso",
      "cn",
      "barie",
      "kiem",
      "soat",
      "ra",
      "vao",
      "security",
      "gate"
    ]
  },
  "iso_cn_cay_kiosk_cam_ung": {
    "name": "Kiosk màn hình cảm ứng",
    "group": "Isometric · Công nghệ & Sci-Fi",
    "groupKey": "iso_cn",
    "category": "prop",
    "aspect": 0.8487,
    "viewBox": "0 0 101 119",
    "tags": [
      "iso",
      "cn",
      "kiosk",
      "man",
      "hinh",
      "cam",
      "ung",
      "tra",
      "cuu"
    ]
  },
  "iso_cn_tram_may_tinh_tron": {
    "name": "Trạm điều khiển đa màn hình",
    "group": "Isometric · Công nghệ & Sci-Fi",
    "groupKey": "iso_cn",
    "category": "prop",
    "aspect": 0.9565,
    "viewBox": "0 0 110 115",
    "tags": [
      "iso",
      "cn",
      "tram",
      "dieu",
      "khien",
      "trung",
      "tam",
      "control",
      "desk"
    ]
  },
  "iso_dp_tru_nuoc_cuu_hoa": {
    "name": "Trụ nước cứu hỏa vỉa hè",
    "group": "Isometric · Đường phố & Dã ngoại",
    "groupKey": "iso_dp",
    "category": "prop",
    "aspect": 0.9302,
    "viewBox": "0 0 80 86",
    "tags": [
      "iso",
      "dp",
      "tru",
      "nuoc",
      "cuu",
      "hoa",
      "fire",
      "hydrant"
    ]
  },
  "iso_dp_bien_bao_cam": {
    "name": "Biển báo giao thông tròn",
    "group": "Isometric · Đường phố & Dã ngoại",
    "groupKey": "iso_dp",
    "category": "prop",
    "aspect": 0.625,
    "viewBox": "0 0 80 128",
    "tags": [
      "iso",
      "dp",
      "bien",
      "bao",
      "giao",
      "thong",
      "traffic",
      "sign"
    ]
  },
  "iso_dp_cho_de_xe_dap": {
    "name": "Giá sắt để xe đạp công cộng",
    "group": "Isometric · Đường phố & Dã ngoại",
    "groupKey": "iso_dp",
    "category": "prop",
    "aspect": 1.4554,
    "viewBox": "0 0 147 101",
    "tags": [
      "iso",
      "dp",
      "gia",
      "de",
      "xe",
      "dap",
      "cong",
      "cong",
      "bike",
      "rack"
    ]
  },
  "iso_dp_cabin_dien_thoai": {
    "name": "Buồng điện thoại công cộng",
    "group": "Isometric · Đường phố & Dã ngoại",
    "groupKey": "iso_dp",
    "category": "prop",
    "aspect": 0.8269,
    "viewBox": "0 0 129 156",
    "tags": [
      "iso",
      "dp",
      "buong",
      "dien",
      "thoai",
      "cong",
      "cong",
      "phone",
      "booth"
    ]
  },
  "iso_dp_nap_cong_tron": {
    "name": "Nắp hố ga mặt đường",
    "group": "Isometric · Đường phố & Dã ngoại",
    "groupKey": "iso_dp",
    "category": "prop",
    "aspect": 1.3375,
    "viewBox": "0 0 107 80",
    "tags": [
      "iso",
      "dp",
      "nap",
      "ho",
      "ga",
      "mat",
      "duong",
      "manhole",
      "cover"
    ]
  },
  "iso_dp_cay_dua_nhiet_doi": {
    "name": "Cây dừa / cọ ven biển",
    "group": "Isometric · Đường phố & Dã ngoại",
    "groupKey": "iso_dp",
    "category": "prop",
    "aspect": 0.8276,
    "viewBox": "0 0 120 145",
    "tags": [
      "iso",
      "dp",
      "cay",
      "dua",
      "co",
      "ven",
      "bien",
      "palm",
      "tree"
    ]
  },
  "iso_dp_xuong_rong_chau": {
    "name": "Cụm cây xương rồng",
    "group": "Isometric · Đường phố & Dã ngoại",
    "groupKey": "iso_dp",
    "category": "prop",
    "aspect": 0.8738,
    "viewBox": "0 0 90 103",
    "tags": [
      "iso",
      "dp",
      "xuong",
      "rong",
      "sa",
      "mac",
      "cactus"
    ]
  },
  "iso_dp_dong_lua_trai": {
    "name": "Đống lửa trại dã ngoại",
    "group": "Isometric · Đường phố & Dã ngoại",
    "groupKey": "iso_dp",
    "category": "prop",
    "aspect": 1.15,
    "viewBox": "0 0 92 80",
    "tags": [
      "iso",
      "dp",
      "dong",
      "lua",
      "trai",
      "cam",
      "trai",
      "campfire"
    ]
  },
  "iso_dp_ban_picnic_go": {
    "name": "Bàn picnic gỗ công viên",
    "group": "Isometric · Đường phố & Dã ngoại",
    "groupKey": "iso_dp",
    "category": "prop",
    "aspect": 1.537,
    "viewBox": "0 0 166 108",
    "tags": [
      "iso",
      "dp",
      "ban",
      "picnic",
      "go",
      "cong",
      "vien",
      "picnic",
      "table"
    ]
  },
  "iso_dp_cung_duong_da": {
    "name": "Lối đá bước dạo sân vườn",
    "group": "Isometric · Đường phố & Dã ngoại",
    "groupKey": "iso_dp",
    "category": "prop",
    "aspect": 1.3563,
    "viewBox": "0 0 118 87",
    "tags": [
      "iso",
      "dp",
      "loi",
      "da",
      "buoc",
      "dao",
      "san",
      "vuon",
      "stepping",
      "stones"
    ]
  },
  "iso_dp_ngoi_den_da_nhat": {
    "name": "Đèn đá sân vườn Á Đông",
    "group": "Isometric · Đường phố & Dã ngoại",
    "groupKey": "iso_dp",
    "category": "prop",
    "aspect": 0.8889,
    "viewBox": "0 0 96 108",
    "tags": [
      "iso",
      "dp",
      "den",
      "da",
      "san",
      "vuon",
      "stone",
      "lantern"
    ]
  },
  "iso_dp_cua_hang_xang": {
    "name": "Trụ bơm xăng (Gas Pump)",
    "group": "Isometric · Đường phố & Dã ngoại",
    "groupKey": "iso_dp",
    "category": "prop",
    "aspect": 0.8803,
    "viewBox": "0 0 103 117",
    "tags": [
      "iso",
      "dp",
      "tru",
      "bom",
      "xang",
      "gas",
      "station",
      "pump"
    ]
  }
};
