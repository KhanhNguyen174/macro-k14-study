// Every lab: id, chapter, labels, related problems, and a lazy loader for its mount function.
export const LABS = [
  { id: 'stability', ch: 2, title: 'Ổn định và saddle', d: 'Phương trình sai phân một biến bằng cobweb, hệ hai biến bằng trị riêng và hướng ổn định', load: () => import('./stability.js').then((m) => m.mount) },
  { id: 'solow', ch: 3, title: 'Solow và Golden Rule', d: 'Tiết kiệm, dân số, công nghệ, độ co giãn CES; trạng thái dừng và đường chuyển tiếp', load: () => import('./solow.js').then((m) => m.mount) },
  { id: 'euler', ch: 4, exam: true, probs: ['P01', 'P02', 'P03'], title: 'Euler và IES', d: 'Bốn hàm hữu dụng cạnh nhau: ai phản ứng mạnh hơn khi lợi suất đổi, hộ nghèo hay hộ giàu', load: () => import('./euler.js').then((m) => m.mount) },
  { id: 'ramsey', ch: 4, title: 'Giản đồ pha Ramsey', d: 'Chọn tiêu dùng ban đầu và xem đường đi: đúng saddle path, hết vốn, hay tích luỹ quá mức', load: () => import('./ramsey.js').then((m) => m.mount) },
  { id: 'twoperiod', ch: 5, title: 'Hai kỳ và hạn mức vay', d: 'Ngân sách hai kỳ, đường bàng quan, điểm thu nhập và ràng buộc vay', load: () => import('./twoperiod.js').then((m) => m.mount) },
  { id: 'fertility', ch: 6, exam: true, probs: ['P04', 'P05'], title: 'Sinh con ngoài ý muốn trong OLG', d: 'Tránh thai hiệu quả hơn làm mức sinh và vốn dừng thay đổi ra sao, khi nuôi con tốn thời gian hoặc tốn tiền', load: () => import('./fertility.js').then((m) => m.mount) },
  { id: 'bride', ch: 6, exam: true, probs: ['P06'], title: 'Đa thê và sính lễ', d: 'Sính lễ tăng: số con giảm, vốn tăng, nền kinh tế chuyển từ đa thê sang một vợ', load: () => import('./bride.js').then((m) => m.mount) },
  { id: 'debt', ch: 6, title: 'Diamond và nợ công', d: 'Tích luỹ quá mức, Golden Rule và khoản nợ đưa nền kinh tế về đúng mức vốn', load: () => import('./debt.js').then((m) => m.mount) },
  { id: 'growth', ch: 7, title: 'Tăng trưởng nội sinh', d: 'Romer, Jones và bậc thang chất lượng: quy mô, dân số và hiệu quả nghiên cứu', load: () => import('./growth.js').then((m) => m.mount) },
  { id: 'traps', ch: 8, title: 'Bẫy nghèo', d: 'Vốn nhân lực, tính thiếu kiên nhẫn và ngoại ứng vốn: ngưỡng không ổn định chia hai số phận', load: () => import('./traps.js').then((m) => m.mount) },
  { id: 'rbc', ch: 9, title: 'Phản ứng xung RBC', d: 'Cú sốc năng suất truyền sang sản lượng, đầu tư, tiêu dùng và giờ làm', load: () => import('./rbc.js').then((m) => m.mount) },
];
export const labById = (id) => LABS.find((l) => l.id === id);
