const areas = [
 {name:'Meme', icon:'smile', placeholder:'Tìm meme, cảm xúc…', rows:[
 ["Absolute Cinema","Game","","Khi pha lật kèo còn hay hơn phim.","2a0e8a8f6714d1e19c59ba7e7c4d3525.jpg"],
 ["Faker đang gọi…","Game","","Khi thiếu đúng một người để đủ đội.","faker.jpg"],
 ["Phí tiền","Game","","Khi mua vé xem đội nhà thua trắng.","mqdefault.jpg"],
 ["Faker cười nhẹ","Game","","Khi đoán đúng nước đi của đối thủ.","faker2.jpg"],
 ["Zeus khóc hết nước mắt","Game","","Khi vừa thăng hạng đã gặp chuỗi thua.","zeus.jpg"],
 ["Thua thì nín","Game","","Khi vừa thắng kèo và muốn trêu đồng đội.","7a73bd92dcd1ff36ae60f4128b4bd68e.jpg"],
 ["Để tôi gánh team","Game","","Khi cả nhóm vừa giành chiến thắng.","chad-faker-flexing-his-world-trophy-v0-juwccxl06uyf1.webp"],
 ["Góc nghiêng bất bại","Game","","Khi thắng trận mà vẫn phải giữ vẻ lạnh lùng.","images (2).jpg"],
 ["Ánh nhìn phán xét","Game","","Khi đồng đội nói cứ tin ở mình.","images (1).jpg"],
 ["Trả lời đi!","Game","","Khi đang chờ đối thủ đáp lại lời thách đấu.","images.jpg"],
 ["Trẫm đang nghe","Hài hước","","Khi bạn chờ nghe lời giải thích của đứa vừa gây chuyện.","phienti.jpg"],
 ["Mèo Huh?","Mèo","","Khi nghe xong vẫn không hiểu chuyện gì.","meme-meo-huh-la-gi-tu-dau-ra-2_NPPF.webp"],
 ["Ủa, gì vậy?","Bối rối","","Khi lời giải thích còn khó hiểu hơn câu hỏi.","images (10).jpg"],
 ["Ai gọi tui dậy?","Mèo","","Khi bị đánh thức trước giờ báo thức.","images (5).jpg"],
 ["Mèo cười chỉ tay","Mèo","","Khi bạn thân vừa tự bóc phốt chính mình.","meme-meo-cuoi-chi-tay-dep-nhat.jpg"],
 ["Ý trời","Bất lực","","Khi kế hoạch hoàn hảo vẫn đổ bể.","930b4b5a2ee97a4db8bd2347db1f6e52.jpg"],
 ["Nụ cười bí hiểm","Mèo","","Khi bạn đã biết trước kết quả.","images (4).jpg"],
 ["Mèo lóe sáng","Mèo","","Khi chợt nghĩ ra một ý tưởng thiên tài.","images (3).jpg"],
 ["Hai anh em đi đâu đấy?","Hài hước","","Khi rủ được bạn đi cùng vào phút cuối.","images (11).jpg"],
 ["Đang kết nối vũ trụ","Bất lực","","Khi não cần khởi động lại.","images (6).jpg"],
 ["Mèo nhập vai","Mèo","","Khi bạn và thú cưng cùng một biểu cảm.","images (7).jpg"],
 ["Mèo ọe","Mèo","","Khi đọc được một câu thả thính quá sến.","Meme-meo-bua-3.jpg"],
 ["Đang nghe đây","Bối rối","","Khi câu chuyện bỗng rẽ sang hướng khác.","images (8).jpg"],
 ["Thấy gì không?","Hài hước","","Khi muốn chỉ cho bạn thân một ví dụ khó đỡ.","images (9).jpg"]
 ]},
 {name:'Văn mẫu',icon:'file',placeholder:'Tìm văn mẫu, tình huống…',rows:[]},
 {name:'Hàng ngon',icon:'bag',placeholder:'Tìm sản phẩm…',rows:[
 ['Bàn phím cơ xanh trắng','Máy tính','Bàn phím nhỏ gọn cho góc làm việc.\nPhím phối hai màu\nBố cục không có cụm phím số',''],
 ['Chuột không dây','Máy tính','Chuột trắng dáng thấp cho bàn làm việc nhỏ.\nKiểu dáng tối giản\nDễ mang theo',''],
 ['Tai nghe chụp tai','Âm thanh','Tai nghe màu đen với đệm ôm tai.\nĐệm đầu mềm\nVành tai lớn',''],
 ['Đèn màn hình','Góc làm việc','Đèn thanh đặt phía trên màn hình.\nTiết kiệm diện tích bàn\nChiếu sáng vùng bàn phím',''],
 ['Giá đỡ laptop','Góc làm việc','Giá kê máy tính xách tay dạng mở.\nNâng màn hình\nKhoảng thoáng bên dưới',''],
 ['Lót chuột đen','Máy tính','Tấm lót chuột màu đen trung tính.\nGóc bo tròn\nBề mặt rộng','']
 ]}
];
areas.forEach((area,a)=>area.items=area.rows.map(([title,cat,body,use,filename],i)=>({a,i,filename,id:filename?'m-'+encodeURIComponent(filename):a+'-'+i,title,cat,body,use})));
areas[2].items.unshift({
 a:2,id:'keyboard-rainbow',title:'bàn phím cơ',cat:'Máy tính',
 body:'Bàn phím cơ với đèn LED Rainbow cho góc chơi game. Thiết kế gọn giúp bạn có thêm chỗ di chuột mà vẫn giữ cụm phím mũi tên riêng.\n13 chế độ ánh sáng để thay đổi hiệu ứng đèn\nHai màu bàn phím để chọn là đen và trắng\nCó hàng phím F1–F12, không có cụm phím số bên phải',
 use:'',
 image:'keyboard',url:'https://s.shopee.vn/7fcPjKjkee'
});

function productDescription(item){
 return [item.body,item.use].filter(Boolean).join('\n').replace(/[ \t]*[|][ \t]*/g,'\n');
}
