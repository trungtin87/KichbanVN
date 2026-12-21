import {
  BibleEntry,
  Project,
  Scene,
  ScreenplayBlock,
  Shot,
  ShotProperties,
  ShotScriptLine,
} from '../types/storyboard';

export const SINTEL_VIDEO_URL = 'https://video.blender.org/w/2PcJe5aZqozRvH7MJ8BTmC';

export const SINTEL_ATTRIBUTION_TEXT =
  'Xin trân trọng cảm ơn và tri ân sâu sắc đạo diễn Colin Levy, nhà sản xuất Ton Roosendaal, biên kịch Esther Wouda, tác giả cốt truyện Martin Lodewijk cùng toàn thể đội ngũ nghệ sĩ Blender Foundation (Dự án phim mở Durian — Sintel, 2010) đã sáng tạo và chia sẻ miễn phí bộ phim này theo giấy phép Creative Commons CC BY 3.0.';

interface RawSintelLine {
  type: 'action' | 'dialogue';
  speaker?: string;
  text: string;
}

interface RawSintelShotDef {
  shotNumber: number; // 1..41
  sceneIndex: number; // 0..6
  duration: number;
  shotSize: string;
  cameraAngle: string;
  movement: string;
  notes?: string;
  transitionOut?: ShotProperties['transitionOut'];
  line: RawSintelLine;
}

const SINTEL_SCENES_DEF: { id: string; title: string; synopsis: string }[] = [
  {
    id: 'sintel_sc_01',
    title: 'NGOẠI. ĐỒNG TUYẾT TRÊN NÚI CAO - NGÀY',
    synopsis: 'Sintel bị phục kích giữa bão tuyết, hạ gục chiến binh canh giữ và cướp ngọn giáo.',
  },
  {
    id: 'sintel_sc_02',
    title: 'NỘI. TÚP LỀU CỦA PHÁP SƯ - LIÊN TIẾP',
    synopsis: 'Sintel ngã gục trước cửa lều ấm áp và trò chuyện cùng vị Pháp sư già.',
  },
  {
    id: 'sintel_sc_03',
    title: 'NGOẠI. THÀNH PHỐ ĐỔ NÁT (HỒI TƯỞNG) - NGÀY',
    synopsis: 'Sintel thời niên thiếu nhặt được chú rồng con bị thương và đặt tên là Scales.',
  },
  {
    id: 'sintel_sc_04',
    title: 'NGOẠI. NHỮNG MÁI NHÀ THÀNH PHỐ (HỒI TƯỞNG) - NGÀY',
    synopsis: 'Những ngày tháng hạnh phúc của Sintel và Scales trước biến cố.',
  },
  {
    id: 'sintel_sc_05',
    title: 'NGOẠI. VÁCH ĐÁ NÚI CAO (HỒI TƯỞNG) - NGÀY',
    synopsis: 'Con rồng trưởng thành khổng lồ sà xuống cướp mất Scales.',
  },
  {
    id: 'sintel_sc_06',
    title: 'NỘI. TÚP LỀU CỦA PHÁP SƯ - HIỆN TẠI',
    synopsis: 'Trở về thực tại, Pháp sư chỉ cho Sintel biết nơi loài rồng trú ngụ đang ở rất gần.',
  },
  {
    id: 'sintel_sc_07',
    title: 'NGOẠI / NỘI. HANG ĐỘNG RỒNG TRÊN ĐỈNH NÚI - NGÀY',
    synopsis: 'Cuộc đối đầu định mệnh và sự thật nghiệt ngã về dấu vết thời gian.',
  },
];

const SINTEL_STORY_SHOTS: RawSintelShotDef[] = [
  // PHÂN CẢNH 01 (Shots 01–03)
  {
    shotNumber: 1,
    sceneIndex: 0,
    duration: 5.5,
    shotSize: 'Toàn cảnh rộng (thấy rõ cả không gian lớn)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Di chuyển máy theo nhân vật',
    notes: 'Mở đầu giữa cơn bão tuyết mịt mù trên vùng núi cao.',
    line: {
      type: 'action',
      text: 'Bão tuyết dữ dội gào thét qua một vùng hoang mạc đóng băng trơ trọi. SINTEL, mình mẩy bầm dập, quấn áo choàng dày và rỉ máu, loạng choạng bước qua lớp tuyết sâu ngập gối.',
    },
  },
  {
    shotNumber: 2,
    sceneIndex: 0,
    duration: 4.5,
    shotSize: 'Trung cảnh (từ thắt lưng trở lên)',
    cameraAngle: 'Góc thấp (nhìn từ dưới lên)',
    movement: 'Quay ngang trái hoặc phải',
    notes: 'Cú phục kích bất ngờ từ màn sương tuyết.',
    line: {
      type: 'action',
      text: 'Một CHIẾN BINH to lớn, dữ tợn bất ngờ lao ra từ màn sương trắng, quật ngã Sintel xuống nền tuyết bằng một cú đánh tàn bạo.',
    },
  },
  {
    shotNumber: 3,
    sceneIndex: 0,
    duration: 6.0,
    shotSize: 'Trung toàn (từ đầu gối trở lên)',
    cameraAngle: 'Góc nghiêng (tạo cảm giác kịch tính)',
    movement: 'Di chuyển máy theo nhân vật',
    notes: 'Giao chiến quyết liệt, Sintel đoạt ngọn giáo và tiếp tục hành trình.',
    line: {
      type: 'action',
      text: 'Sintel vùng vẫy, né đòn hiểm và dùng kỹ năng chiến đấu cùng lưỡi dao đen ngắn để phản công. Với một đòn quyết định, nàng ghim chặt hắn xuống tuyết, giật lấy ngọn giáo dài rồi bỏ lại kẻ thù giữa giá lạnh.',
    },
  },

  // PHÂN CẢNH 02 (Shots 04–15)
  {
    shotNumber: 4,
    sceneIndex: 1,
    duration: 5.5,
    shotSize: 'Toàn cảnh (thấy toàn thân nhân vật)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    notes: 'Chuyển không gian từ bão tuyết lạnh lẽo vào ánh lửa ấm trong túp lều.',
    line: {
      type: 'action',
      text: 'Sintel xô bật cánh cửa gỗ của một túp lều ấm áp ánh đèn leo lét rồi đổ gục xuống sàn. Một PHÁP SƯ già đang cời than bên bếp lửa. Ông điềm tĩnh ngước lên nhìn nàng tự băng bó vết thương.',
    },
  },
  {
    shotNumber: 5,
    sceneIndex: 1,
    duration: 6.5,
    shotSize: 'Trung cận (từ ngực trở lên)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    line: {
      type: 'dialogue',
      speaker: 'PHÁP SƯ',
      text: 'Lưỡi dao này mang quá khứ đen tối. Nó đã đổ quá nhiều máu vô tội. Cô thật dại dột khi độc hành mà chẳng chuẩn bị gì. May cho cô là máu vẫn còn chảy trong huyết quản.',
    },
  },
  {
    shotNumber: 6,
    sceneIndex: 1,
    duration: 2.5,
    shotSize: 'Cận cảnh (gương mặt hoặc chi tiết)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    line: {
      type: 'dialogue',
      speaker: 'SINTEL',
      text: 'Cảm ơn ông.',
    },
  },
  {
    shotNumber: 7,
    sceneIndex: 1,
    duration: 4.0,
    shotSize: 'Trung cận (từ ngực trở lên)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    line: {
      type: 'dialogue',
      speaker: 'PHÁP SƯ',
      text: 'Vậy... Điều gì đưa cô tới vùng đất của Những Người Gác Cổng?',
    },
  },
  {
    shotNumber: 8,
    sceneIndex: 1,
    duration: 3.0,
    shotSize: 'Cận cảnh (gương mặt hoặc chi tiết)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    line: {
      type: 'dialogue',
      speaker: 'SINTEL',
      text: 'Cháu đang đi tìm một ai đó.',
    },
  },
  {
    shotNumber: 9,
    sceneIndex: 1,
    duration: 3.0,
    shotSize: 'Trung cận (từ ngực trở lên)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    line: {
      type: 'dialogue',
      speaker: 'PHÁP SƯ',
      text: 'Một người rất thân thương? Một tri kỷ?',
    },
  },
  {
    shotNumber: 10,
    sceneIndex: 1,
    duration: 2.5,
    shotSize: 'Cận cảnh (gương mặt hoặc chi tiết)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    line: {
      type: 'dialogue',
      speaker: 'SINTEL',
      text: 'Một con rồng.',
    },
  },
  {
    shotNumber: 11,
    sceneIndex: 1,
    duration: 3.5,
    shotSize: 'Trung cận (từ ngực trở lên)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    line: {
      type: 'dialogue',
      speaker: 'PHÁP SƯ',
      text: 'Một cuộc săn đầy hiểm nguy cho kẻ đơn độc.',
    },
  },
  {
    shotNumber: 12,
    sceneIndex: 1,
    duration: 3.5,
    shotSize: 'Cận cảnh (gương mặt hoặc chi tiết)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    line: {
      type: 'dialogue',
      speaker: 'SINTEL',
      text: 'Từ ngày biết nhớ đến giờ, cháu vốn luôn chỉ có một mình.',
    },
  },
  {
    shotNumber: 13,
    sceneIndex: 1,
    duration: 3.0,
    shotSize: 'Trung cận (từ ngực trở lên)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    line: {
      type: 'action',
      text: 'Pháp sư nhìn Sintel đầy thấu hiểu.',
    },
  },
  {
    shotNumber: 14,
    sceneIndex: 1,
    duration: 3.5,
    shotSize: 'Trung cận (từ ngực trở lên)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    line: {
      type: 'dialogue',
      speaker: 'PHÁP SƯ',
      text: 'Hãy kể cho ta nghe câu chuyện của cô.',
    },
  },
  {
    shotNumber: 15,
    sceneIndex: 1,
    duration: 4.0,
    shotSize: 'Cận cảnh (gương mặt hoặc chi tiết)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Đẩy máy tiến gần nhân vật',
    notes: 'Ánh lửa hắt lên gương mặt Sintel, dẫn vào hồi tưởng.',
    transitionOut: { type: 'dissolve', durationSec: 0.7 },
    line: {
      type: 'action',
      text: 'Sintel khựng lại, đăm chiêu nhìn vào ngọn lửa bập bùng, để tâm trí trôi ngược về quá khứ.',
    },
  },

  // PHÂN CẢNH 03 (Shots 16–19)
  {
    shotNumber: 16,
    sceneIndex: 2,
    duration: 4.5,
    shotSize: 'Toàn cảnh rộng (thấy rõ cả không gian lớn)',
    cameraAngle: 'Góc cao (nhìn từ trên xuống)',
    movement: 'Quay ngang trái hoặc phải',
    notes: 'Hồi tưởng về thành phố đổ nát ấm sắc nắng xưa.',
    line: {
      type: 'action',
      text: 'Sintel khi còn nhỏ tuổi hơn, ánh mắt sáng trong, đang len lỏi qua những phế tích đổ nát hoang tàn của thành phố cổ.',
    },
  },
  {
    shotNumber: 17,
    sceneIndex: 2,
    duration: 4.5,
    shotSize: 'Trung cận (từ ngực trở lên)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Đẩy máy tiến gần nhân vật',
    line: {
      type: 'action',
      text: 'Một tiếng rên yếu ớt vang lên. Sintel lần theo âm thanh và tìm thấy một chú rồng con bất lực mắc kẹt dưới đống gạch vụn, một bên cánh bị rách toạc.',
    },
  },
  {
    shotNumber: 18,
    sceneIndex: 2,
    duration: 3.5,
    shotSize: 'Cận cảnh (gương mặt hoặc chi tiết)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    line: {
      type: 'dialogue',
      speaker: 'SINTEL',
      text: 'Sắp xong rồi. Suỵt... Này, nằm yên nào.',
    },
  },
  {
    shotNumber: 19,
    sceneIndex: 2,
    duration: 5.5,
    shotSize: 'Trung cảnh (từ thắt lưng trở lên)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    notes: 'Chi tiết băng bó vết thương ở cánh — manh mối then chốt của toàn bộ câu chuyện.',
    line: {
      type: 'action',
      text: 'Nàng nhẹ nhàng băng bó cánh cho nó, đút thức ăn và chăm sóc đến khi bình phục. Một sợi dây gắn bó sâu sắc nảy nở giữa hai kẻ cô độc. Nàng đặt tên nó là SCALES.',
    },
  },

  // PHÂN CẢNH 04 (Shots 20–22)
  {
    shotNumber: 20,
    sceneIndex: 3,
    duration: 4.5,
    shotSize: 'Toàn cảnh (thấy toàn thân nhân vật)',
    cameraAngle: 'Góc thấp (nhìn từ dưới lên)',
    movement: 'Di chuyển máy theo nhân vật',
    line: {
      type: 'action',
      text: 'Scales lúc này đã lớn hơn, có thể lượn những quãng ngắn, tinh nghịch nô đùa cùng Sintel băng qua các mái ngói đất nung.',
    },
  },
  {
    shotNumber: 21,
    sceneIndex: 3,
    duration: 3.0,
    shotSize: 'Trung cận (từ ngực trở lên)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Di chuyển máy theo nhân vật',
    line: {
      type: 'dialogue',
      speaker: 'SINTEL',
      text: 'Bắt lấy nó, Scales! Cố lên!',
    },
  },
  {
    shotNumber: 22,
    sceneIndex: 3,
    duration: 4.0,
    shotSize: 'Toàn cảnh rộng (thấy rõ cả không gian lớn)',
    cameraAngle: 'Góc thấp (nhìn từ dưới lên)',
    movement: 'Quay dọc lên hoặc xuống',
    line: {
      type: 'action',
      text: 'Scales lượn vòng quanh nàng, rít vui sướng và nhào lộn giữa không trung đầy nắng.',
    },
  },

  // PHÂN CẢNH 05 (Shots 23–26)
  {
    shotNumber: 23,
    sceneIndex: 4,
    duration: 4.5,
    shotSize: 'Toàn cảnh rộng (thấy rõ cả không gian lớn)',
    cameraAngle: 'Góc thấp (nhìn từ dưới lên)',
    movement: 'Quay dọc lên hoặc xuống',
    notes: 'Bóng đen khổng lồ đổ xuống bất ngờ giữa bầu trời.',
    line: {
      type: 'action',
      text: 'Trong lúc cả hai đang nghỉ chân trên mỏm đá thoáng đãng, một bóng đen rùng rợn bất ngờ trùm xuống. Một CON RỒNG TRƯỞNG THÀNH khổng lồ lao từ trên mây xuống như tia chớp.',
    },
  },
  {
    shotNumber: 24,
    sceneIndex: 4,
    duration: 4.5,
    shotSize: 'Trung toàn (từ đầu gối trở lên)',
    cameraAngle: 'Góc nghiêng (tạo cảm giác kịch tính)',
    movement: 'Di chuyển máy theo nhân vật',
    line: {
      type: 'action',
      text: 'Trước khi Sintel kịp phản ứng, con rồng lớn quặp chặt Scales trong bộ vuốt sắt rồi vỗ cánh bay vút lên trời.',
    },
  },
  {
    shotNumber: 25,
    sceneIndex: 4,
    duration: 3.0,
    shotSize: 'Cận cảnh (gương mặt hoặc chi tiết)',
    cameraAngle: 'Góc thấp (nhìn từ dưới lên)',
    movement: 'Máy đứng yên',
    line: {
      type: 'dialogue',
      speaker: 'SINTEL',
      text: 'Scales? Đúng rồi! Cố lên! Scales!',
    },
  },
  {
    shotNumber: 26,
    sceneIndex: 4,
    duration: 4.5,
    shotSize: 'Toàn cảnh (thấy toàn thân nhân vật)',
    cameraAngle: 'Góc cao (nhìn từ trên xuống)',
    movement: 'Kéo máy lùi xa nhân vật',
    transitionOut: { type: 'dissolve', durationSec: 0.7 },
    line: {
      type: 'action',
      text: 'Sintel gào khóc bất lực nhìn người bạn duy nhất bị xé khỏi tay mình, mở đầu cho cuộc tìm kiếm dai dẳng suốt nhiều năm trời.',
    },
  },

  // PHÂN CẢNH 06 (Shots 27–29)
  {
    shotNumber: 27,
    sceneIndex: 5,
    duration: 3.5,
    shotSize: 'Cận cảnh (gương mặt hoặc chi tiết)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    line: {
      type: 'action',
      text: 'Sintel bừng tỉnh khỏi dòng hồi ức, nước mắt rưng rưng khi nhìn vị Pháp sư.',
    },
  },
  {
    shotNumber: 28,
    sceneIndex: 5,
    duration: 2.5,
    shotSize: 'Cận cảnh (gương mặt hoặc chi tiết)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    line: {
      type: 'dialogue',
      speaker: 'SINTEL',
      text: 'Cháu đã thất bại rồi.',
    },
  },
  {
    shotNumber: 29,
    sceneIndex: 5,
    duration: 5.0,
    shotSize: 'Trung cận (từ ngực trở lên)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    line: {
      type: 'dialogue',
      speaker: 'PHÁP SƯ',
      text: 'Cô chỉ không nhìn thấy thôi... Đây chính là vùng đất của rồng, Sintel ạ. Cô đã đến gần hơn cô tưởng nhiều.',
    },
  },

  // PHÂN CẢNH 07 (Shots 30–41)
  {
    shotNumber: 30,
    sceneIndex: 6,
    duration: 4.5,
    shotSize: 'Toàn cảnh rộng (thấy rõ cả không gian lớn)',
    cameraAngle: 'Góc thấp (nhìn từ dưới lên)',
    movement: 'Quay dọc lên hoặc xuống',
    line: {
      type: 'action',
      text: 'Sintel trèo qua vách đá dựng đứng hiểm trở, kéo mình vào bên trong một hang đá rộng mênh mông cao tít trên tầng mây.',
    },
  },
  {
    shotNumber: 31,
    sceneIndex: 6,
    duration: 6.5,
    shotSize: 'Toàn cảnh (thấy toàn thân nhân vật)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Đẩy máy tiến gần nhân vật',
    line: {
      type: 'action',
      text: 'Xương trắng và tro tàn vương vãi khắp mặt đất. Phía trước, nàng phát hiện một con rồng khổng lồ đang ngủ say, bên cạnh là một chú rồng non nhỏ bé. Đinh ninh con rồng lớn chính là kẻ đã cướp Scales năm xưa — còn rồng con là người bạn của mình — nàng rút vũ khí sẵn sàng.',
    },
  },
  {
    shotNumber: 32,
    sceneIndex: 6,
    duration: 3.5,
    shotSize: 'Trung cận (từ ngực trở lên)',
    cameraAngle: 'Góc thấp (nhìn từ dưới lên)',
    movement: 'Máy đứng yên',
    line: {
      type: 'action',
      text: 'Tiếng bước chân đánh thức con rồng khổng lồ. Nó quay đầu lại, chạm mắt với Sintel.',
    },
  },
  {
    shotNumber: 33,
    sceneIndex: 6,
    duration: 5.0,
    shotSize: 'Trung cận (từ ngực trở lên)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Đẩy máy tiến gần nhân vật',
    notes: 'Khoảnh khắc con rồng nhận ra Sintel nhưng không hề tấn công.',
    line: {
      type: 'action',
      text: 'Con quái thú khổng lồ nhìn nàng không hề có sát khí tức thời, mà đầy sự nhận ra ngỡ ngàng và đau đớn. Nó chần chừ, cúi thấp đầu xuống nhún nhường, từ chối tung đòn phản kháng.',
    },
  },
  {
    shotNumber: 34,
    sceneIndex: 6,
    duration: 4.5,
    shotSize: 'Trung toàn (từ đầu gối trở lên)',
    cameraAngle: 'Góc nghiêng (tạo cảm giác kịch tính)',
    movement: 'Đẩy máy tiến gần nhân vật',
    line: {
      type: 'action',
      text: 'Bị che mắt bởi nỗi ám ảnh tìm kiếm suốt bao năm, Sintel siết chặt trái tim, lao tới đâm ngập lưỡi dao đen vào lồng ngực con rồng trưởng thành.',
    },
  },
  {
    shotNumber: 35,
    sceneIndex: 6,
    duration: 3.5,
    shotSize: 'Toàn cảnh (thấy toàn thân nhân vật)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Kéo máy lùi xa nhân vật',
    line: {
      type: 'action',
      text: 'Con rồng đổ rầm xuống nền đá, trút hơi thở cuối cùng đầy bi thương.',
    },
  },
  {
    shotNumber: 36,
    sceneIndex: 6,
    duration: 3.5,
    shotSize: 'Trung cận (từ ngực trở lên)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    line: {
      type: 'action',
      text: 'Sintel đứng đó trong tư thế chiến thắng, thở dốc nặng nhọc — rồi bất chợt đông cứng toàn thân.',
    },
  },
  {
    shotNumber: 37,
    sceneIndex: 6,
    duration: 4.5,
    shotSize: 'Đặc tả (cực gần mắt, tay, đồ vật)',
    cameraAngle: 'Góc cao (nhìn từ trên xuống)',
    movement: 'Đẩy máy tiến gần nhân vật',
    notes: 'Cao trào nhận ra vết sẹo trên cánh rồng.',
    line: {
      type: 'action',
      text: 'Nàng nhìn thấy một vết sẹo dài quen thuộc vắt ngang màng cánh con rồng lớn — chính xác là vết thương nàng từng tự tay băng bó năm xưa ở thành phố đổ nát.',
    },
  },
  {
    shotNumber: 38,
    sceneIndex: 6,
    duration: 7.5,
    shotSize: 'Cận cảnh (gương mặt hoặc chi tiết)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    line: {
      type: 'action',
      text: 'Nỗi kinh hoàng ập xuống như sấm sét. Nàng bàng hoàng hiểu ra sự thật tàn khốc: sinh vật khổng lồ này CHÍNH LÀ Scales đã lớn khôn. Suốt những năm tháng đằng đẵng đi tìm, nàng đã già đi, còn người bạn yêu quý của nàng đã trưởng thành — và nàng vừa tự tay giết chết thứ mình yêu thương nhất đời.',
    },
  },
  {
    shotNumber: 39,
    sceneIndex: 6,
    duration: 4.5,
    shotSize: 'Trung cảnh (từ thắt lưng trở lên)',
    cameraAngle: 'Góc cao (nhìn từ trên xuống)',
    movement: 'Máy đứng yên',
    line: {
      type: 'action',
      text: 'Sintel quỵ xuống đầu gối, bật khóc nức nở bên xác người bạn tri kỷ.',
    },
  },
  {
    shotNumber: 40,
    sceneIndex: 6,
    duration: 4.0,
    shotSize: 'Trung cảnh (từ thắt lưng trở lên)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Máy đứng yên',
    line: {
      type: 'action',
      text: 'Phía sau nàng, chú rồng con rên khe khẽ, rụt rè bước ra khỏi bóng tối, ngước đôi mắt ngây thơ dõi theo nàng.',
    },
  },
  {
    shotNumber: 41,
    sceneIndex: 6,
    duration: 6.0,
    shotSize: 'Toàn cảnh rộng (thấy rõ cả không gian lớn)',
    cameraAngle: 'Ngang tầm mắt',
    movement: 'Kéo máy lùi xa nhân vật',
    notes: 'Chuyển cảnh: MỜ DẦN HẾT.',
    transitionOut: { type: 'fade-black', durationSec: 0.8 },
    line: {
      type: 'action',
      text: 'Chậm rãi, tan nát và tiều tụy, Sintel đứng dậy loạng choạng bước ra khỏi hang động hướng về ánh mặt trời chói chang — chẳng hay biết đứa con của Scales đang lặng lẽ bước theo từng dấu chân của nàng.',
    },
  },
];

const pad2 = (n: number) => String(n).padStart(2, '0');

export function createSintelOfficialProject(): Project {
  const now = Date.now();
  const closingSceneId = 'sintel_sc_08_credits';

  const scenes: Scene[] = [
    ...SINTEL_SCENES_DEF.map((s) => ({
      id: s.id,
      title: s.title,
      synopsis: s.synopsis,
    })),
    {
      id: closingSceneId,
      title: 'PHẦN KẾT · NGUỒN PHIM & LỜI TRI ÂN TÁC GIẢ',
      synopsis:
        'Thông tin tác giả, giấy phép Creative Commons CC BY 3.0, liên kết phim gốc Sintel (2010) và lời cảm ơn tri ân.',
    },
  ];

  const storyShots: Shot[] = SINTEL_STORY_SHOTS.map((def) => {
    const numTag = pad2(def.shotNumber);
    const sceneDef = SINTEL_SCENES_DEF[def.sceneIndex];
    const voiceProfile =
      def.line.type === 'dialogue'
        ? def.line.speaker === 'PHÁP SƯ'
          ? 'male'
          : 'female'
        : undefined;

    const scriptLine: ShotScriptLine = {
      id: `sintel_ln_${numTag}`,
      type: def.line.type,
      ...(def.line.speaker ? { speaker: def.line.speaker } : {}),
      text: def.line.text,
      ...(voiceProfile ? { voiceProfile } : {}),
    };

    return {
      id: `sintel_shot_${numTag}`,
      sceneId: sceneDef.id,
      background: '#0D0D10',
      updatedAt: now,
      properties: {
        shotSize: def.shotSize,
        cameraAngle: def.cameraAngle,
        movement: def.movement,
        duration: def.duration,
        lens: '35mm CinemaScope',
        ...(def.notes ? { notes: def.notes } : {}),
        ...(def.transitionOut ? { transitionOut: def.transitionOut } : {}),
      },
      scriptLines: [scriptLine],
      elements: [
        {
          id: `sintel_img_${numTag}`,
          type: 'image',
          name: `Cảnh phim Sintel #${numTag}`,
          src: `/assets/sintel/shot_${numTag}.jpg`,
          objectFit: 'cover',
          isBackground: true,
          x: 0,
          y: 0,
          width: 1920,
          height: 820,
          rotation: 0,
          locked: true,
        },
      ],
    };
  });

  const closingCreditsShot: Shot = {
    id: 'sintel_shot_42_credits',
    sceneId: closingSceneId,
    background: '#121214',
    updatedAt: now,
    properties: {
      shotSize: 'Toàn cảnh rộng (thấy rõ cả không gian lớn)',
      cameraAngle: 'Ngang tầm mắt',
      movement: 'Máy đứng yên',
      duration: 6.0,
      lens: 'End Credits',
      notes: 'Trang kết nguồn phim gốc Sintel và lời cảm ơn tri ân các tác giả Blender Foundation.',
    },
    scriptLines: [
      {
        id: 'sintel_ln_42_tribute',
        type: 'action',
        text: SINTEL_ATTRIBUTION_TEXT,
      },
      {
        id: 'sintel_ln_42_link',
        type: 'caption',
        text: `Xem phim gốc Sintel (2010): ${SINTEL_VIDEO_URL}`,
      },
    ],
    elements: [
      {
        id: 'sintel_cred_frame',
        type: 'shape',
        name: 'Khung viền tri ân',
        shape: 'rect',
        strokeColor: '#363644',
        fillColor: '#16161B',
        strokeWidth: 3,
        x: 72,
        y: 54,
        width: 1776,
        height: 712,
        rotation: 0,
        locked: true,
      },
      {
        id: 'sintel_cred_eyebrow',
        type: 'text',
        name: 'Tiêu đề phần kết',
        text: 'PHẦN KẾT · NGUỒN PHIM & LỜI TRI ÂN TÁC GIẢ',
        fontSize: 22,
        color: '#9CA3AF',
        align: 'center',
        bold: true,
        x: 160,
        y: 94,
        width: 1600,
        height: 48,
        rotation: 0,
      },
      {
        id: 'sintel_cred_title',
        type: 'text',
        name: 'Tên tác phẩm',
        text: 'SINTEL — BLENDER OPEN MOVIE (2010)',
        fontSize: 54,
        color: '#FFFFFF',
        align: 'center',
        bold: true,
        x: 160,
        y: 158,
        width: 1600,
        height: 92,
        rotation: 0,
      },
      {
        id: 'sintel_cred_rule',
        type: 'shape',
        name: 'Đường phân cách',
        shape: 'line',
        strokeColor: '#FFFFFF',
        fillColor: 'transparent',
        strokeWidth: 2,
        x: 680,
        y: 268,
        width: 560,
        height: 16,
        rotation: 0,
      },
      {
        id: 'sintel_cred_authors',
        type: 'text',
        name: 'Tác giả & Đơn vị sản xuất',
        text: 'Đạo diễn: Colin Levy · Sản xuất: Ton Roosendaal · Biên kịch: Esther Wouda (Truyện: Martin Lodewijk)\nBlender Foundation (Project Durian) · Giấy phép Creative Commons CC BY 3.0',
        fontSize: 26,
        color: '#E5E7EB',
        align: 'center',
        x: 140,
        y: 302,
        width: 1640,
        height: 108,
        rotation: 0,
      },
      {
        id: 'sintel_cred_thanks',
        type: 'text',
        name: 'Lời cảm ơn tri ân',
        text: 'Xin trân trọng cảm ơn và tri ân các tác giả cùng đội ngũ nghệ sĩ Blender Foundation đã sáng tạo và chia sẻ miễn phí kiệt tác này cho cộng đồng làm phim và học tập toàn cầu.',
        fontSize: 26,
        color: '#D1D5DB',
        align: 'center',
        italic: true,
        x: 180,
        y: 434,
        width: 1560,
        height: 150,
        rotation: 0,
      },
      {
        id: 'sintel_cred_url',
        type: 'text',
        name: 'Liên kết phim gốc',
        text: `Xem phim gốc: ${SINTEL_VIDEO_URL}`,
        fontSize: 26,
        color: '#93C5FD',
        align: 'center',
        bold: true,
        x: 140,
        y: 626,
        width: 1640,
        height: 76,
        rotation: 0,
      },
    ],
  };

  const screenplay: ScreenplayBlock[] = [];
  let currentScIdx = -1;
  for (const def of SINTEL_STORY_SHOTS) {
    if (def.sceneIndex !== currentScIdx) {
      currentScIdx = def.sceneIndex;
      const sc = SINTEL_SCENES_DEF[currentScIdx];
      screenplay.push({
        id: `sintel_sp_h_${currentScIdx + 1}`,
        type: 'scene-heading',
        text: sc.title,
        sceneNumber: String(currentScIdx + 1),
        synopsis: sc.synopsis,
      });
    }
    if (def.line.type === 'dialogue') {
      screenplay.push({
        id: `sintel_sp_c_${def.shotNumber}`,
        type: 'character',
        text: def.line.speaker || 'NHÂN VẬT',
      });
      screenplay.push({
        id: `sintel_sp_d_${def.shotNumber}`,
        type: 'dialogue',
        text: def.line.text,
      });
    } else {
      screenplay.push({
        id: `sintel_sp_a_${def.shotNumber}`,
        type: 'action',
        text: def.line.text,
      });
    }
  }
  screenplay.push({
    id: 'sintel_sp_trans_end',
    type: 'transition',
    text: 'MỜ DẦN HẾT.',
  });
  screenplay.push({
    id: 'sintel_sp_h_8',
    type: 'scene-heading',
    text: 'PHẦN KẾT · NGUỒN PHIM & LỜI TRI ÂN TÁC GIẢ',
    sceneNumber: '8',
    synopsis: 'Thông tin nguồn phim Sintel (2010), giấy phép CC BY 3.0 và lời tri ân các tác giả.',
  });
  screenplay.push({
    id: 'sintel_sp_a_tribute',
    type: 'general',
    text: SINTEL_ATTRIBUTION_TEXT,
  });
  screenplay.push({
    id: 'sintel_sp_a_url',
    type: 'general',
    text: `Liên kết phim gốc Sintel (2010): ${SINTEL_VIDEO_URL}`,
  });

  const bibleEntries: BibleEntry[] = [
    {
      id: 'sintel_bible_1',
      kind: 'character',
      name: 'SINTEL',
      role: 'Nữ chiến binh trẻ',
      description: 'Kiên cường, cô độc, dành nhiều năm lưu lạc để tìm lại chú rồng Scales.',
      characterId: 'adult-female',
    },
    {
      id: 'sintel_bible_2',
      kind: 'character',
      name: 'PHÁP SƯ',
      role: 'Người gác cổng vùng đất rồng',
      description: 'Hiểu quy luật thời gian và dẫn dắt Sintel nhìn lại hành trình của chính mình.',
      characterId: 'adult-male',
    },
    {
      id: 'sintel_bible_3',
      kind: 'character',
      name: 'SCALES',
      role: 'Chú rồng đồng hành',
      description: 'Được Sintel cứu khi còn nhỏ ở thành phố đổ nát với vết thương đặc trưng ở cánh.',
      characterId: 'kid-male',
    },
    {
      id: 'sintel_bible_4',
      kind: 'location',
      name: 'Vùng đất của Những Người Gác Cổng',
      role: 'Bối cảnh',
      description:
        'Miền núi tuyết khắc nghiệt dẫn tới hang ổ của loài rồng cổ đại. Chỉ những lữ khách mang theo quyết tâm sinh tử mới đặt chân tới được đây.',
    },
    {
      id: 'sintel_bible_5',
      kind: 'prop',
      name: 'Blender Foundation — Dự án Phim Mở Durian',
      role: 'Nguồn phim & Tri ân tác giả (CC BY 3.0)',
      description: `${SINTEL_ATTRIBUTION_TEXT}\nXem phim gốc: ${SINTEL_VIDEO_URL}`,
    },
  ];

  return {
    id: 'proj_sintel_official',
    title: 'SINTEL (DỰ ÁN PHIM MỞ DURIAN)',
    info: 'Bản mẫu chính thức · 41 cảnh cắt từ phim gốc + Phần kết & Tri ân tác giả · CinemaScope 1920×820',
    synopsis:
      'Sintel bị phục kích giữa bão tuyết trên đường tới Vùng đất của Những Người Gác Cổng, hồi tưởng lại những ngày tháng cứu và gắn bó cùng chú rồng con Scales trước khi đối mặt với sự thật tàn khốc trong hang động rồng.',
    sourceUrl: SINTEL_VIDEO_URL,
    attribution: SINTEL_ATTRIBUTION_TEXT,
    coverStyle: 'dusk',
    style: 'ink',
    canvasWidth: 1920,
    canvasHeight: 820,
    sceneNumbering: 'automatic',
    scriptDetails: {
      scriptTitle: 'SINTEL (DỰ ÁN PHIM MỞ DURIAN)',
      authors: 'Esther Wouda (Truyện: Martin Lodewijk) · Đạo diễn: Colin Levy · Blender Foundation',
      contact: `${SINTEL_VIDEO_URL} · Giấy phép Creative Commons CC BY 3.0`,
      draftDate: 'Bản dịch học tập · Creative Commons CC BY 3.0',
      version: '1.0',
    },
    screenplayMeta: {
      subtitle: 'Kịch bản đầy đủ phim ngắn mã nguồn mở · Blender Open Movie (Sintel, 2010)',
      credit: 'Biên kịch gốc & Đội ngũ sáng tạo',
      source: SINTEL_VIDEO_URL,
      copyright: 'Creative Commons CC BY 3.0 · Blender Foundation (Project Durian)',
      showSceneNumbers: true,
    },
    screenplay,
    scenes,
    shots: [...storyShots, closingCreditsShot],
    bibleEntries,
    createdAt: now,
    updatedAt: now,
  };
}
