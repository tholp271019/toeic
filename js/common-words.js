// Từ điển nhỏ đi kèm app, tự soạn: các từ thông dụng hay gặp trong đề mà gói từ vựng không có. Mỗi dòng: từ|loại|nghĩa.
// Loại: n danh từ, v động từ, a tính từ, r trạng từ, p giới từ, c liên từ, o đại từ, h cụm từ. Từ có hai loại nghĩa khác hẳn thì ghi hai dòng.
export const COMMON_WORDS = `
the|a|mạo từ, chỉ thứ đã được nhắc tới hoặc đã rõ
an|a|một
will|v|sẽ
will|n|di chúc; ý chí
would|v|sẽ (trong quá khứ hoặc giả định); (would like) muốn
can|v|có thể
can|n|lon, hộp thiếc
cannot|v|không thể
could|v|có thể (lịch sự hoặc quá khứ)
may|v|có thể, có lẽ; được phép
might|v|có thể, có lẽ
must|v|phải
shall|v|sẽ; (hỏi đề nghị) nhé
should|v|nên
be|v|thì, là, ở
have|v|có; đã (thì hoàn thành)
do|v|làm
i|o|tôi
you|o|bạn, các bạn
he|o|anh ấy, ông ấy
she|o|cô ấy, bà ấy
it|o|nó
we|o|chúng tôi, chúng ta
they|o|họ, chúng
me|o|tôi (tân ngữ)
him|o|anh ấy (tân ngữ)
us|o|chúng tôi, chúng ta (tân ngữ)
them|o|họ, chúng (tân ngữ)
my|a|của tôi
your|a|của bạn
his|a|của anh ấy
her|a|của cô ấy
her|o|cô ấy (tân ngữ)
its|a|của nó
our|a|của chúng tôi, của chúng ta
their|a|của họ, của chúng
mine|o|cái của tôi
yours|o|cái của bạn
myself|o|chính tôi
yourself|o|chính bạn
himself|o|chính anh ấy
herself|o|chính cô ấy
itself|o|chính nó
ourselves|o|chính chúng ta
themselves|o|chính họ
this|a|này
that|a|đó, kia
that|c|rằng
these|a|những... này
those|a|những... đó
who|o|ai; người mà
whom|o|ai, người mà (tân ngữ)
whose|a|của ai; mà... của người đó
which|o|cái nào; cái mà
what|o|cái gì, gì
when|r|khi nào
when|c|khi
where|r|ở đâu
where|c|nơi mà
why|r|tại sao
how|r|như thế nào, bằng cách nào
to|p|đến, tới; (trước động từ) để
of|p|của
in|p|trong, ở; vào (tháng, năm)
on|p|trên; vào (ngày)
at|p|ở, tại; lúc (giờ)
for|p|cho; trong (khoảng thời gian)
from|p|từ
with|p|với, cùng với
as|p|với tư cách là, như là
as|c|khi; bởi vì
and|c|và
or|c|hoặc
but|c|nhưng
if|c|nếu
so|c|vì vậy, nên
so|r|rất, quá
than|c|hơn (khi so sánh)
then|r|sau đó; vậy thì
there|r|ở đó; (there is) có
here|r|ở đây
now|r|bây giờ
only|r|chỉ
not|r|không
no|a|không, không có
yes|r|vâng, có
up|r|lên
down|r|xuống
out|r|ra ngoài
off|r|rời khỏi; tắt; được nghỉ
off|p|khỏi
first|a|đầu tiên, thứ nhất
one|n|một; cái, người (đã nhắc tới)
two|n|hai
three|n|ba
four|n|bốn
five|n|năm
six|n|sáu
seven|n|bảy
eight|n|tám
nine|n|chín
ten|n|mười
eleven|n|mười một
twelve|n|mười hai
fifteen|n|mười lăm
twenty|n|hai mươi
thirty|n|ba mươi
forty|n|bốn mươi
fifty|n|năm mươi
company|n|công ty
office|n|văn phòng
time|n|thời gian; lần
make|v|làm, tạo ra; khiến cho
take|v|lấy, mang; đi (xe); mất (thời gian)
get|v|nhận được, lấy; trở nên
call|v|gọi điện; gọi là
call|n|cuộc gọi
work|v|làm việc; hoạt động
work|n|công việc
look|v|nhìn; trông có vẻ
want|v|muốn
need|v|cần
know|v|biết
think|v|nghĩ
say|v|nói
tell|v|kể, bảo, cho biết
ask|v|hỏi; yêu cầu
see|v|nhìn thấy; gặp; hiểu
come|v|đến
go|v|đi
give|v|đưa, cho
use|v|sử dụng
use|n|việc sử dụng
help|v|giúp đỡ
find|v|tìm thấy; nhận thấy
mean|v|có nghĩa là; có ý định
expect|v|mong đợi, dự kiến
start|v|bắt đầu
begin|v|bắt đầu
end|v|kết thúc
end|n|cuối, phần cuối
last|a|cuối cùng; vừa qua
last|v|kéo dài
next|a|tiếp theo, kế bên
new|a|mới
good|a|tốt, hay
best|a|tốt nhất
better|a|tốt hơn
well|r|tốt, giỏi
great|a|tuyệt vời; to lớn
high|a|cao
low|a|thấp
large|a|lớn, rộng
small|a|nhỏ
big|a|to, lớn
long|a|dài; lâu
short|a|ngắn; thấp; thiếu
old|a|cũ; già
young|a|trẻ
early|a|sớm
early|r|sớm
late|a|muộn, trễ
late|r|muộn
free|a|miễn phí; rảnh
open|v|mở, mở cửa
open|a|đang mở
close|v|đóng, đóng cửa
close|a|gần; thân
right|a|đúng; bên phải
right|n|quyền; bên phải
left|a|bên trái
left|r|về bên trái
leave|v|rời đi; để lại
leave|n|kỳ nghỉ phép
year|n|năm
month|n|tháng
week|n|tuần
weekday|n|ngày trong tuần (thứ Hai đến thứ Sáu)
weekend|n|cuối tuần
hour|n|giờ, tiếng đồng hồ
hours|n|giờ (làm việc, mở cửa)
minute|n|phút
moment|n|lúc, khoảnh khắc
today|r|hôm nay
tomorrow|r|ngày mai
yesterday|r|hôm qua
tonight|r|tối nay
overnight|r|qua đêm
morning|n|buổi sáng
noon|n|12 giờ trưa
afternoon|n|buổi chiều
evening|n|buổi tối
night|n|đêm
people|n|mọi người, người ta
person|n|người
man|n|người đàn ông
woman|n|người phụ nữ
child|n|đứa trẻ
kid|n|đứa trẻ
teenager|n|thiếu niên
adult|n|người lớn
friend|n|bạn
family|n|gia đình
parent|n|cha hoặc mẹ
brother|n|anh trai, em trai
sister|n|chị gái, em gái
daughter|n|con gái
wife|n|vợ
neighbor|n|hàng xóm
lady|n|quý bà, phụ nữ
gentlemen|n|quý ông (số nhiều)
business|n|việc kinh doanh; doanh nghiệp
information|n|thông tin
job|n|công việc, việc làm
hotel|n|khách sạn
restaurant|n|nhà hàng
shop|n|cửa hàng
shop|v|mua sắm
store|n|cửa hàng
store|v|cất giữ, lưu trữ
city|n|thành phố
town|n|thị trấn
village|n|ngôi làng
country|n|đất nước; vùng quê
county|n|hạt, quận
state|n|bang; tình trạng
state|v|tuyên bố, nêu rõ
nation|n|quốc gia
national|a|thuộc quốc gia
world|n|thế giới
global|a|toàn cầu
worldwide|r|trên toàn thế giới
abroad|r|ở nước ngoài
overseas|r|ở nước ngoài
foreign|a|thuộc nước ngoài
number|n|số; số lượng
date|n|ngày; cuộc hẹn
problem|n|vấn đề
trouble|n|rắc rối, khó khăn
program|n|chương trình
line|n|hàng, dòng; đường dây; dòng sản phẩm
row|n|hàng, dãy
sure|a|chắc chắn
computer|n|máy tính
laptop|n|máy tính xách tay
car|n|xe hơi
truck|n|xe tải
bus|n|xe buýt
train|n|tàu hỏa
train|v|đào tạo
taxi|n|xe tắc xi
cab|n|xe tắc xi
bicycle|n|xe đạp
bike|n|xe đạp
boat|n|thuyền
ship|n|tàu thủy
ship|v|gửi hàng
plane|n|máy bay
airplane|n|máy bay
airline|n|hãng hàng không
airport|n|sân bay
automobile|n|xe hơi
vehicle|n|xe cộ
home|n|nhà
house|n|ngôi nhà
apartment|n|căn hộ
member|n|thành viên
membership|n|tư cách thành viên, thẻ hội viên
center|n|trung tâm; ở giữa
central|a|ở trung tâm, chính
food|n|thức ăn
meal|n|bữa ăn
breakfast|n|bữa sáng
lunch|n|bữa trưa
luncheon|n|bữa tiệc trưa
dinner|n|bữa tối
dessert|n|món tráng miệng
snack|n|đồ ăn nhẹ
build|v|xây dựng
building|n|tòa nhà
soon|r|sớm, chẳng bao lâu
team|n|đội, nhóm
question|n|câu hỏi
question|v|nghi ngờ; hỏi
answer|n|câu trả lời
answer|v|trả lời
money|n|tiền
let|v|để cho, cho phép
talk|v|nói chuyện
talk|n|bài nói chuyện
speak|v|nói
speech|n|bài phát biểu
conversation|n|cuộc trò chuyện
listen|v|lắng nghe
listener|n|người nghe
hear|v|nghe thấy
several|a|một vài
subject|n|chủ đề; tiêu đề thư; môn học
way|n|cách; đường đi
word|n|từ; lời nói
set|v|đặt, để; thiết lập
set|n|bộ
according|p|(according to) theo như
phone|n|điện thoại
telephone|n|điện thoại
smartphone|n|điện thoại thông minh
card|n|thẻ; thiệp
lot|n|(a lot of) nhiều; lô đất, bãi đỗ xe
buy|v|mua
buyer|n|người mua
sell|v|bán
pay|v|trả tiền
paid|a|có trả lương; đã trả tiền
paycheck|n|tiền lương, séc lương
bill|n|hóa đơn
cost|n|chi phí
cost|v|tốn, có giá
street|n|đường phố
road|n|con đường
lane|n|làn đường, ngõ
highway|n|đường cao tốc
bridge|n|cây cầu
same|a|giống nhau, cùng
different|a|khác nhau
difference|n|sự khác biệt
similar|a|tương tự
care|n|sự chăm sóc; sự cẩn thận
care|v|quan tâm
careful|a|cẩn thận
already|r|đã, rồi
still|r|vẫn, vẫn còn
yet|r|chưa; đã... chưa
just|r|vừa mới; chỉ
almost|r|gần như
ever|r|từng, có bao giờ
never|r|không bao giờ
always|r|luôn luôn
usually|r|thường xuyên, thông thường
usual|a|thông thường
often|r|thường
sometimes|r|đôi khi
rarely|r|hiếm khi
again|r|lại, lần nữa
twice|r|hai lần
once|r|một lần
once|c|ngay khi, một khi
together|r|cùng nhau
instead|r|thay vào đó
however|r|tuy nhiên
therefore|r|do đó, vì vậy
otherwise|r|nếu không thì; khác đi
meanwhile|r|trong lúc đó
meantime|n|(in the meantime) trong lúc chờ đợi
nevertheless|r|tuy nhiên, dù vậy
thus|r|do đó, như vậy
also|r|cũng
too|r|quá; cũng
quite|r|khá, hoàn toàn
very|r|rất
rather|r|khá là; (rather than) thay vì
even|r|thậm chí, ngay cả
perhaps|r|có lẽ
maybe|r|có lẽ
probably|r|có lẽ, chắc là
definitely|r|chắc chắn
especially|r|đặc biệt là
simply|r|đơn giản là, chỉ
approximately|r|xấp xỉ, khoảng
reasonably|r|một cách hợp lý, khá
unfortunately|r|thật không may
unfortunate|a|không may
really|r|thật sự
ago|r|trước đây
away|r|xa, cách xa; vắng mặt
back|r|trở lại, về phía sau
back|n|phía sau; lưng
ahead|r|phía trước; trước
forward|r|về phía trước
further|r|xa hơn, thêm nữa
far|a|xa
far|r|xa; (so far) cho đến nay
near|p|gần
nearby|a|gần đó, lân cận
nearly|r|gần như
around|p|xung quanh; khoảng
across|p|băng qua, bên kia
along|p|dọc theo
among|p|trong số, giữa (nhiều thứ)
between|p|giữa (hai thứ)
behind|p|phía sau
beside|p|bên cạnh
besides|r|ngoài ra
below|p|bên dưới
above|p|bên trên
under|p|dưới; đang trong quá trình
inside|p|bên trong
outside|p|bên ngoài
outdoor|a|ngoài trời
outdoors|r|ngoài trời
indoor|a|trong nhà
beyond|p|vượt quá, bên kia
toward|p|về phía; góp cho
upon|p|trên; ngay khi
onto|p|lên trên
against|p|chống lại; dựa vào
without|p|không có
within|p|trong vòng, bên trong
during|p|trong suốt
until|p|cho đến khi
till|p|cho đến khi
since|c|từ khi; bởi vì
except|p|ngoại trừ
despite|p|mặc dù
unlike|p|không giống như
per|p|mỗi
plus|p|cộng thêm
via|p|qua, bằng
although|c|mặc dù
though|c|mặc dù
whether|c|liệu có... không
while|c|trong khi
whenever|c|bất cứ khi nào
unless|c|trừ khi
either|o|một trong hai
neither|o|không cái nào trong hai
such|a|như vậy, như thế
own|a|của riêng
own|v|sở hữu
owner|n|chủ sở hữu
wait|v|chờ đợi
percent|n|phần trăm
percentage|n|tỉ lệ phần trăm
try|v|thử; cố gắng
important|a|quan trọng
importance|n|tầm quan trọng
name|n|tên
name|v|đặt tên; bổ nhiệm
class|n|lớp học; hạng
course|n|khóa học; món ăn trong bữa
lesson|n|bài học
grade|n|điểm số; khối lớp; loại
school|n|trường học
college|n|trường cao đẳng, đại học
university|n|trường đại học
student|n|học sinh, sinh viên
teacher|n|giáo viên
teach|v|dạy
professor|n|giáo sư
education|n|giáo dục
educate|v|giáo dục
graduate|v|tốt nghiệp
graduate|n|người đã tốt nghiệp
graduation|n|lễ tốt nghiệp
scholarship|n|học bổng
semester|n|học kỳ
learn|v|học; biết được
exam|n|kỳ thi
group|n|nhóm
space|n|không gian, chỗ trống
finish|v|hoàn thành
complete|v|hoàn thành
completion|n|sự hoàn thành
keep|v|giữ; tiếp tục
put|v|đặt, để
hold|v|cầm; tổ chức; giữ
bring|v|mang đến
carry|v|mang, vác; bán (mặt hàng)
send|v|gửi
pick|v|chọn; hái; (pick up) đón, lấy
choose|v|chọn
decide|v|quyết định
change|v|thay đổi
change|n|sự thay đổi; tiền lẻ
move|v|di chuyển; chuyển nhà
turn|v|rẽ; xoay; (turn on/off) bật, tắt
turn|n|lượt
stop|v|dừng lại
stop|n|trạm dừng
stay|v|ở lại, lưu trú
stay|n|thời gian lưu trú
sit|v|ngồi
stand|v|đứng
stand|n|quầy, sạp
walk|v|đi bộ
run|v|chạy; điều hành
drive|v|lái xe
drive|n|chuyến đi xe; ổ đĩa
driver|n|tài xế
ride|v|đi (xe), cưỡi
ride|n|chuyến đi nhờ xe
fly|v|bay
climb|v|leo, trèo
fall|v|rơi, giảm
fall|n|mùa thu; sự sụt giảm
rise|v|tăng lên
rise|n|sự tăng
grow|v|phát triển, tăng; trồng
cut|v|cắt; cắt giảm
cut|n|sự cắt giảm
break|v|làm vỡ, hỏng
break|n|giờ nghỉ
broken|a|bị hỏng, vỡ
fix|v|sửa chữa
catch|v|bắt, bắt kịp
throw|v|ném; (throw away) vứt bỏ
pull|v|kéo
push|v|đẩy
drop|v|đánh rơi; giảm; (drop off) giao, trả
drop|n|sự sụt giảm
hit|v|đánh, va vào
hang|v|treo
lay|v|đặt, trải; (lay off) sa thải
lie|v|nằm; nói dối
lean|v|dựa, nghiêng
bend|v|cúi, uốn cong
lift|v|nâng lên
raise|v|nâng lên, tăng; gây quỹ
raise|n|sự tăng lương
reach|v|đạt tới; liên lạc được
shake|v|lắc; (shake hands) bắt tay
wave|v|vẫy tay
point|v|chỉ vào
point|n|điểm; ý chính
eat|v|ăn
drink|v|uống
drink|n|đồ uống
cook|v|nấu ăn
cook|n|người nấu ăn
bake|v|nướng (bánh)
bakery|n|tiệm bánh
fry|v|chiên, rán
wash|v|rửa, giặt
clean|v|làm sạch
clean|a|sạch sẽ
cleaner|n|người dọn dẹp; chất tẩy
wipe|v|lau
sweep|v|quét
wear|v|mặc, đội, đeo
sleep|v|ngủ
wake|v|thức dậy
smile|v|mỉm cười
sing|v|hát
singer|n|ca sĩ
dance|v|nhảy múa
play|v|chơi; phát (nhạc)
play|n|vở kịch
player|n|người chơi; cầu thủ
win|v|thắng, giành được
lose|v|mất; thua
lost|a|bị mất, bị lạc
miss|v|bỏ lỡ; nhớ
forget|v|quên
remember|v|nhớ
remind|v|nhắc nhở
believe|v|tin
feel|v|cảm thấy
feeling|n|cảm giác
love|v|yêu, rất thích
like|v|thích
like|p|giống như
hate|v|ghét
hope|v|hy vọng
hope|n|niềm hy vọng
wish|v|ước, mong muốn
wonder|v|tự hỏi
guess|v|đoán
understand|v|hiểu
agree|v|đồng ý
seem|v|dường như
appear|v|xuất hiện; có vẻ
become|v|trở thành
happen|v|xảy ra
exist|v|tồn tại
show|v|cho thấy, trình bày
show|n|buổi diễn, chương trình
bet|v|cá, chắc là
save|v|tiết kiệm; lưu; cứu
saving|n|khoản tiết kiệm
spend|v|tiêu (tiền), dành (thời gian)
lend|v|cho vay, cho mượn
borrow|v|mượn, vay
owe|v|nợ
afford|v|đủ tiền trả, có khả năng chi
cause|v|gây ra
cause|n|nguyên nhân
enjoy|v|thích, tận hưởng
enjoyable|a|thú vị, dễ chịu
thank|v|cảm ơn
welcome|v|chào đón
welcome|a|được chào đón
congratulations|n|lời chúc mừng
excuse|v|thứ lỗi
sorry|a|xin lỗi; lấy làm tiếc
please|r|làm ơn, vui lòng
able|a|có thể, có khả năng
ready|a|sẵn sàng
real|a|thật
true|a|đúng, thật
wrong|a|sai; hỏng hóc
bad|a|xấu, tệ
nice|a|đẹp, dễ chịu
fine|a|ổn; tốt
fine|n|tiền phạt
perfect|a|hoàn hảo
happy|a|vui, hài lòng
glad|a|vui mừng
delighted|a|rất vui mừng
proud|a|tự hào
afraid|a|sợ; (I'm afraid) e rằng
worry|v|lo lắng
tired|a|mệt mỏi
bored|a|chán
boring|a|nhàm chán
confused|a|bối rối
surprised|a|ngạc nhiên
surprise|n|sự ngạc nhiên
interesting|a|thú vị
exciting|a|hào hứng, thú vị
beautiful|a|đẹp
beauty|n|vẻ đẹp
wonderful|a|tuyệt vời
amazing|a|đáng kinh ngạc
fantastic|a|tuyệt vời
incredible|a|khó tin, tuyệt vời
excellent|a|xuất sắc
pleasant|a|dễ chịu
favorite|a|yêu thích
popular|a|phổ biến, được ưa chuộng
famous|a|nổi tiếng
lucky|a|may mắn
luck|n|vận may
easy|a|dễ
easily|r|một cách dễ dàng
hard|a|khó; cứng
hard|r|chăm chỉ
difficult|a|khó
difficulty|n|sự khó khăn
simple|a|đơn giản
busy|a|bận rộn
quiet|a|yên tĩnh
loud|a|ồn, to tiếng
noise|n|tiếng ồn
fast|a|nhanh
fast|r|nhanh
quick|a|nhanh chóng
slow|a|chậm
heavy|a|nặng; (giao thông) đông
light|a|nhẹ; sáng
light|n|ánh sáng; đèn
bright|a|sáng; tươi
dark|a|tối; đậm
warm|a|ấm
hot|a|nóng
cold|a|lạnh
cold|n|cảm lạnh
cool|a|mát
dry|a|khô
wet|a|ướt
soft|a|mềm
smooth|a|êm, suôn sẻ
sharp|a|sắc; đột ngột
strong|a|mạnh; bền
weak|a|yếu
deep|a|sâu
wide|a|rộng
broad|a|rộng
narrow|a|hẹp
thick|a|dày
thin|a|mỏng
tall|a|cao
tight|a|chặt, sít sao
loose|a|lỏng
flat|a|phẳng; bằng
straight|a|thẳng
straight|r|thẳng
round|a|tròn
square|n|quảng trường; hình vuông
huge|a|khổng lồ
tiny|a|rất nhỏ
extra|a|thêm
full|a|đầy; kín chỗ
empty|a|trống rỗng
whole|a|toàn bộ
half|n|một nửa
third|a|thứ ba
fourth|a|thứ tư
fifth|a|thứ năm
single|a|đơn, một; độc thân
double|v|tăng gấp đôi
pair|n|cặp, đôi
couple|n|cặp; (a couple of) một vài
few|a|ít, một vài
less|a|ít hơn
least|a|ít nhất
hundred|n|một trăm
thousand|n|một nghìn
million|n|một triệu
billion|n|một tỉ
dozen|n|một tá, mười hai
enough|a|đủ
plenty|n|nhiều, dư dả
sum|n|tổng số tiền
idea|n|ý tưởng
thought|n|suy nghĩ
opinion|n|ý kiến
reason|n|lý do
fact|n|sự thật
example|n|ví dụ
story|n|câu chuyện; tầng nhà
news|n|tin tức
note|n|ghi chú
note|v|lưu ý
message|n|tin nhắn, lời nhắn
letter|n|lá thư; chữ cái
text|n|văn bản; tin nhắn
text|v|nhắn tin
mail|n|thư từ
mail|v|gửi thư
stamp|n|con tem; con dấu
page|n|trang
paragraph|n|đoạn văn
sentence|n|câu
title|n|tiêu đề; chức danh
article|n|bài báo
magazine|n|tạp chí
newspaper|n|tờ báo
newsletter|n|bản tin
journal|n|tạp chí chuyên ngành; nhật ký
journalist|n|nhà báo
book|n|cuốn sách
book|v|đặt chỗ
bookstore|n|hiệu sách
library|n|thư viện
novel|n|tiểu thuyết
poem|n|bài thơ
author|n|tác giả
writer|n|người viết, nhà văn
write|v|viết
written|a|bằng văn bản
read|v|đọc
reader|n|độc giả
print|v|in
copy|n|bản sao; cuốn
copy|v|sao chép
photocopy|n|bản sao chụp
photo|n|bức ảnh
photograph|n|bức ảnh
photograph|v|chụp ảnh
photographer|n|nhiếp ảnh gia
photography|n|nhiếp ảnh
picture|n|bức tranh, bức ảnh
portrait|n|chân dung
image|n|hình ảnh
graphic|n|hình minh họa, biểu đồ
chart|n|biểu đồ
map|n|bản đồ
list|n|danh sách
list|v|liệt kê
sign|n|biển hiệu; dấu hiệu
sign|v|ký tên
paper|n|giấy; bài báo
paperwork|n|giấy tờ, thủ tục
sheet|n|tờ, tấm
folder|n|thư mục, bìa hồ sơ
file|n|hồ sơ, tệp
file|v|nộp; lưu hồ sơ
form|n|mẫu đơn; hình thức
form|v|hình thành
log|n|nhật ký, sổ ghi
handbook|n|sổ tay
calendar|n|lịch
data|n|dữ liệu
table|n|cái bàn; bảng số liệu
desk|n|bàn làm việc
chair|n|cái ghế
chair|v|chủ trì
seat|n|chỗ ngồi
bench|n|ghế dài
couch|n|ghế sofa
sofa|n|ghế sofa
bed|n|giường
bedroom|n|phòng ngủ
bathroom|n|phòng tắm, nhà vệ sinh
kitchen|n|nhà bếp
room|n|phòng; chỗ trống
ballroom|n|phòng khiêu vũ, phòng tiệc lớn
hall|n|hội trường; hành lang
hallway|n|hành lang
lobby|n|sảnh
lounge|n|phòng chờ
basement|n|tầng hầm
stockroom|n|kho hàng
studio|n|xưởng (nghệ thuật); trường quay
lab|n|phòng thí nghiệm
floor|n|sàn nhà; tầng
ceiling|n|trần nhà
wall|n|bức tường
roof|n|mái nhà
door|n|cửa ra vào
window|n|cửa sổ
gate|n|cổng
fence|n|hàng rào
entrance|n|lối vào
exit|n|lối ra
stairs|n|cầu thang
downstairs|r|ở tầng dưới
upstairs|r|ở tầng trên
elevator|n|thang máy
ladder|n|cái thang
closet|n|tủ quần áo, tủ kho
cabinet|n|tủ
shelf|n|cái kệ
drawer|n|ngăn kéo
counter|n|quầy
countertop|n|mặt bàn bếp
box|n|hộp, thùng
bag|n|túi
backpack|n|ba lô
basket|n|cái giỏ
cart|n|xe đẩy
bottle|n|chai
glass|n|ly; thủy tinh
glasses|n|kính mắt
cup|n|tách
mug|n|cốc có quai
plate|n|cái đĩa
dish|n|món ăn; cái đĩa
bowl|n|cái bát
pot|n|nồi; chậu cây
pan|n|cái chảo
knife|n|con dao
fork|n|cái nĩa
spoon|n|cái thìa
key|n|chìa khóa
key|a|then chốt, quan trọng
lock|v|khóa
lock|n|ổ khóa
clock|n|đồng hồ
watch|v|xem, theo dõi
watch|n|đồng hồ đeo tay
lamp|n|đèn
mirror|n|gương
umbrella|n|cái ô
towel|n|khăn tắm
soap|n|xà phòng
toy|n|đồ chơi
gift|n|món quà
prize|n|giải thưởng
flower|n|hoa
plant|n|cây; nhà máy
plant|v|trồng
tree|n|cây
grass|n|cỏ
lawn|n|bãi cỏ
garden|n|khu vườn
botanical|a|thuộc thực vật
farm|n|nông trại
farmer|n|nông dân
field|n|cánh đồng; lĩnh vực
forest|n|khu rừng
wood|n|gỗ
wooden|a|bằng gỗ
metal|n|kim loại
plastic|n|nhựa
leather|n|da thuộc
gold|n|vàng
silver|n|bạc
stone|n|đá
sand|n|cát
sandy|a|có cát
island|n|hòn đảo
beach|n|bãi biển
coast|n|bờ biển
sea|n|biển
ocean|n|đại dương
bay|n|vịnh
river|n|dòng sông
lake|n|cái hồ
mountain|n|ngọn núi
hill|n|ngọn đồi
hike|v|đi bộ đường dài
hike|n|chuyến đi bộ đường dài
trail|n|đường mòn
path|n|lối đi
walkway|n|lối đi bộ
climate|n|khí hậu
weather|n|thời tiết
rain|n|mưa
rain|v|mưa
rainy|a|có mưa
raincoat|n|áo mưa
snow|n|tuyết
storm|n|cơn bão
wind|n|gió
sun|n|mặt trời
sunny|a|nắng
sunshine|n|ánh nắng
sky|n|bầu trời
temperature|n|nhiệt độ
heat|n|nhiệt, sức nóng
heat|v|làm nóng
air|n|không khí
fire|n|lửa, hỏa hoạn
fire|v|sa thải
smoke|n|khói
smoke|v|hút thuốc
water|n|nước
water|v|tưới nước
ice|n|đá, nước đá
ground|n|mặt đất
earth|n|trái đất
nature|n|thiên nhiên; bản chất
natural|a|tự nhiên
wild|a|hoang dã
wildlife|n|động vật hoang dã
animal|n|động vật
pet|n|thú cưng
dog|n|con chó
cat|n|con mèo
bird|n|con chim
fish|n|cá
insect|n|côn trùng
season|n|mùa
spring|n|mùa xuân
summer|n|mùa hè
winter|n|mùa đông
autumn|n|mùa thu
holiday|n|ngày lễ, kỳ nghỉ
vacation|n|kỳ nghỉ
festival|n|lễ hội
party|n|bữa tiệc; bên (trong hợp đồng)
birthday|n|sinh nhật
wedding|n|đám cưới
ceremony|n|buổi lễ
celebration|n|lễ kỷ niệm
event|n|sự kiện
expo|n|triển lãm
fair|n|hội chợ
fair|a|công bằng
parade|n|cuộc diễu hành
picnic|n|buổi dã ngoại
retreat|n|chuyến đi nghỉ kết hợp họp nhóm
summit|n|hội nghị cấp cao; đỉnh núi
trip|n|chuyến đi
tour|n|chuyến tham quan
tourist|n|khách du lịch
tourism|n|ngành du lịch
travel|v|đi lại, du lịch
traveler|n|du khách
cruise|n|chuyến du thuyền
adventure|n|cuộc phiêu lưu
souvenir|n|quà lưu niệm
camp|n|trại
tent|n|lều
resort|n|khu nghỉ dưỡng
inn|n|quán trọ
guest|n|khách
visitor|n|khách tham quan
visit|v|thăm, ghé
visit|n|chuyến thăm
arrive|v|đến nơi
arrival|n|sự đến nơi
return|v|trở về; trả lại
return|n|sự trở về; việc trả lại
cross|v|băng qua
pass|v|đi qua; đỗ (kỳ thi); chuyển
pass|n|thẻ ra vào, vé
track|n|đường ray; sân điền kinh
track|v|theo dõi
station|n|nhà ga, trạm
subway|n|tàu điện ngầm
shuttle|n|xe đưa đón
traffic|n|giao thông, xe cộ
wheel|n|bánh xe
tire|n|lốp xe
engine|n|động cơ
gas|n|xăng; khí đốt
oil|n|dầu
battery|n|pin, ắc quy
toll|n|phí cầu đường
speed|n|tốc độ
distance|n|khoảng cách
mile|n|dặm (khoảng 1,6 km)
meter|n|mét; đồng hồ đo
kilometer|n|ki-lô-mét
inch|n|inch (2,54 cm)
foot|n|bàn chân; foot (khoảng 30 cm)
square|a|vuông
size|n|kích cỡ
shape|n|hình dạng
weight|n|cân nặng
height|n|chiều cao
length|n|chiều dài, độ dài
depth|n|độ sâu
color|n|màu sắc
red|a|màu đỏ
blue|a|màu xanh dương
green|a|màu xanh lá; thân thiện môi trường
yellow|a|màu vàng
white|a|màu trắng
black|a|màu đen
brown|a|màu nâu
orange|n|quả cam; màu cam
gray|a|màu xám
paint|v|sơn; vẽ
paint|n|sơn
painting|n|bức tranh
art|n|nghệ thuật
artist|n|nghệ sĩ, họa sĩ
design|n|thiết kế
design|v|thiết kế
drawing|n|bản vẽ
draw|v|vẽ; thu hút
craft|n|đồ thủ công
museum|n|bảo tàng
gallery|n|phòng trưng bày
theater|n|nhà hát, rạp
movie|n|bộ phim
film|n|bộ phim
video|n|đoạn phim
camera|n|máy ảnh, máy quay
screen|n|màn hình
television|n|ti vi
radio|n|đài phát thanh
channel|n|kênh
podcast|n|chương trình phát thanh trên mạng
music|n|âm nhạc
musical|a|thuộc âm nhạc
musical|n|vở nhạc kịch
musician|n|nhạc sĩ, nhạc công
song|n|bài hát
band|n|ban nhạc
album|n|tập nhạc; tập ảnh
concert|n|buổi hòa nhạc
jazz|n|nhạc jazz
drama|n|kịch
comedy|n|hài kịch
actor|n|diễn viên
director|n|giám đốc; đạo diễn
fan|n|người hâm mộ; quạt
crowd|n|đám đông
contest|n|cuộc thi
race|n|cuộc đua
game|n|trò chơi, trận đấu
sport|n|thể thao
soccer|n|bóng đá
football|n|bóng đá
golf|n|môn gôn
volleyball|n|bóng chuyền
swim|v|bơi
swimming|n|bơi lội
pool|n|hồ bơi
gym|n|phòng tập thể dục
exercise|n|bài tập; sự tập thể dục
exercise|v|tập thể dục; thực hiện
fitness|n|thể lực
yoga|n|môn yoga
stadium|n|sân vận động
playground|n|sân chơi
park|n|công viên
park|v|đỗ xe
parking|n|việc đỗ xe, chỗ đỗ xe
garage|n|nhà để xe; xưởng sửa xe
neighborhood|n|khu phố
community|n|cộng đồng
area|n|khu vực
district|n|quận, khu vực
region|n|vùng, khu vực
downtown|r|ở khu trung tâm thành phố
urban|a|thuộc đô thị
suburb|n|ngoại ô
north|n|phía bắc
south|n|phía nam
east|n|phía đông
west|n|phía tây
northern|a|ở phía bắc
southern|a|ở phía nam
eastern|a|ở phía đông
western|a|ở phía tây
corner|n|góc
side|n|bên, phía
top|n|đỉnh, phần trên
bottom|n|đáy, phần dưới
middle|n|ở giữa
front|n|phía trước
edge|n|mép, rìa
inside|n|bên trong
block|n|khối; dãy nhà
spot|n|chỗ, địa điểm; vết
place|n|nơi, chỗ
place|v|đặt, để
plaza|n|quảng trường; khu mua sắm
tower|n|tòa tháp
castle|n|lâu đài
pavilion|n|gian nhà, gian trưng bày
terrace|n|sân thượng, sân hiên
patio|n|sân hiên
balcony|n|ban công
marina|n|bến du thuyền
estate|n|bất động sản; tài sản
bank|n|ngân hàng; bờ sông
hospital|n|bệnh viện
clinic|n|phòng khám
pharmacy|n|hiệu thuốc
doctor|n|bác sĩ
dentist|n|nha sĩ
nurse|n|y tá
medicine|n|thuốc; y học
medical|a|thuộc y tế
drug|n|thuốc
health|n|sức khỏe
healthy|a|khỏe mạnh, lành mạnh
healthcare|n|chăm sóc sức khỏe
wellness|n|sức khỏe toàn diện
sick|a|ốm, bệnh
disease|n|bệnh
cancer|n|ung thư
injury|n|chấn thương
hurt|v|làm đau, đau
headache|n|đau đầu
insomnia|n|chứng mất ngủ
stress|n|sự căng thẳng
stress|v|nhấn mạnh
surgery|n|phẫu thuật; phòng khám
diet|n|chế độ ăn
body|n|cơ thể
head|n|đầu; người đứng đầu
head|v|đi về phía; đứng đầu
face|n|khuôn mặt
face|v|đối mặt; quay về phía
eye|n|mắt
ear|n|tai
teeth|n|răng (số nhiều)
hair|n|tóc
hand|n|bàn tay
hand|v|đưa, trao
arm|n|cánh tay
leg|n|cái chân
heart|n|trái tim
blood|n|máu
life|n|cuộc sống
live|v|sống
live|a|trực tiếp
lifetime|n|cả đời; tuổi thọ
death|n|cái chết
age|n|tuổi; thời đại
clothes|n|quần áo
clothing|n|quần áo
cloth|n|vải
dress|n|váy
dress|v|ăn mặc
shirt|n|áo sơ mi
skirt|n|chân váy
pants|n|quần dài
coat|n|áo khoác dài
jacket|n|áo khoác
sweater|n|áo len
suit|n|bộ vest
suit|v|phù hợp với
tie|n|cà vạt
tie|v|buộc
hat|n|mũ
cap|n|mũ lưỡi trai; nắp
scarf|n|khăn quàng
glove|n|găng tay
shoe|n|giày
boot|n|giày ống
sneakers|n|giày thể thao
helmet|n|mũ bảo hiểm
pocket|n|túi áo, túi quần
uniform|n|đồng phục
jewelry|n|trang sức
ring|n|nhẫn; tiếng chuông
ring|v|reo
laundry|n|đồ giặt; tiệm giặt
fashion|n|thời trang
style|n|phong cách, kiểu dáng
coffee|n|cà phê
tea|n|trà
milk|n|sữa
juice|n|nước ép
beer|n|bia
wine|n|rượu vang
bread|n|bánh mì
toast|n|bánh mì nướng; lời nâng ly
sandwich|n|bánh mì kẹp
pizza|n|bánh pizza
cake|n|bánh ngọt
pie|n|bánh nướng có nhân
pastry|n|bánh ngọt
cheese|n|phô mai
butter|n|bơ
egg|n|trứng
meat|n|thịt
chicken|n|thịt gà; con gà
steak|n|bít tết
soup|n|canh, súp
salad|n|rau trộn
sauce|n|nước sốt
salt|n|muối
sugar|n|đường
fruit|n|trái cây
apple|n|quả táo
vegetable|n|rau củ
corn|n|ngô
rice|n|cơm, gạo
chocolate|n|sô cô la
cream|n|kem
sweet|a|ngọt
fresh|a|tươi
delicious|a|ngon
vegetarian|n|người ăn chay
buffet|n|tiệc tự chọn
cafe|n|quán cà phê
café|n|quán cà phê
cafeteria|n|căng tin
eatery|n|quán ăn
bar|n|quán rượu; thanh
grill|n|vỉ nướng
grocery|n|hàng tạp hóa
supermarket|n|siêu thị
mall|n|trung tâm mua sắm
market|n|chợ; thị trường
retail|n|bán lẻ
sale|n|việc bán hàng; đợt giảm giá
sales|n|doanh số; bộ phận bán hàng
salesperson|n|nhân viên bán hàng
shopper|n|người mua sắm
cheap|a|rẻ
inexpensive|a|không đắt
expensive|a|đắt
price|n|giá
cash|n|tiền mặt
coin|n|đồng xu
dollar|n|đô la
credit|n|tín dụng; lời ghi công
income|n|thu nhập
tax|n|thuế
rich|a|giàu; phong phú
poor|a|nghèo; kém
gain|v|giành được, tăng
earn|v|kiếm được
trade|n|thương mại; ngành nghề
trade|v|trao đổi, buôn bán
commerce|n|thương mại
economy|n|nền kinh tế
economic|a|thuộc kinh tế
economist|n|nhà kinh tế
industry|n|ngành công nghiệp
industrial|a|thuộc công nghiệp
factory|n|nhà máy
machine|n|máy móc
machinery|n|máy móc (nói chung)
tool|n|dụng cụ
technology|n|công nghệ
technical|a|thuộc kỹ thuật
technique|n|kỹ thuật, phương pháp
technician|n|kỹ thuật viên
engineer|n|kỹ sư
engineering|n|ngành kỹ thuật
science|n|khoa học
scientist|n|nhà khoa học
researcher|n|nhà nghiên cứu
test|n|bài kiểm tra
test|v|kiểm tra, thử
trial|n|sự dùng thử; phiên tòa
internet|n|mạng internet
online|a|trực tuyến
web|n|mạng; trang web
website|n|trang web
app|n|ứng dụng
mobile|a|di động
wireless|a|không dây
digital|a|kỹ thuật số
password|n|mật khẩu
download|v|tải xuống
upload|v|tải lên
click|v|bấm chuột
type|n|loại
type|v|đánh máy
typing|n|việc đánh máy
button|n|cái nút
switch|v|chuyển đổi
switch|n|công tắc
cable|n|dây cáp
electric|a|chạy bằng điện
electrical|a|thuộc về điện
electricity|n|điện
energy|n|năng lượng
power|n|điện; quyền lực
solar|a|thuộc mặt trời
printer|n|máy in
projector|n|máy chiếu
calculator|n|máy tính bỏ túi
fax|n|bản fax, máy fax
refrigerator|n|tủ lạnh
oven|n|lò nướng
stove|n|bếp
filter|n|bộ lọc
pipe|n|ống
pump|n|máy bơm
tape|n|băng keo; băng ghi
pen|n|bút mực
pencil|n|bút chì
ink|n|mực
label|n|nhãn
label|v|dán nhãn
tag|n|nhãn, thẻ giá
badge|n|thẻ tên, huy hiệu
flag|n|lá cờ
logo|n|biểu tượng
ad|n|quảng cáo
manager|n|quản lý, trưởng phòng
assistant|n|trợ lý
secretary|n|thư ký
clerk|n|nhân viên (văn phòng, bán hàng)
boss|n|sếp
leader|n|người lãnh đạo
lead|v|dẫn dắt; dẫn đến
chief|a|chính, đứng đầu
senior|a|cấp cao; lâu năm
staff|n|nhân viên (tập thể)
worker|n|công nhân, người lao động
crew|n|đội, tổ làm việc
partner|n|đối tác
intern|n|thực tập sinh
mechanic|n|thợ máy
lawyer|n|luật sư
architect|n|kiến trúc sư
accountant|n|kế toán viên
accounting|n|ngành kế toán
editor|n|biên tập viên
designer|n|nhà thiết kế
programmer|n|lập trình viên
operator|n|người vận hành; tổng đài viên
attendant|n|người phục vụ
guard|n|bảo vệ
police|n|cảnh sát
captain|n|thuyền trưởng, cơ trưởng; đội trưởng
citizen|n|công dân
mayor|n|thị trưởng
king|n|vua
government|n|chính phủ
law|n|luật
court|n|tòa án; sân (thể thao)
crime|n|tội phạm
theft|n|vụ trộm
illegal|a|bất hợp pháp
rule|n|quy tắc
public|a|công cộng
public|n|công chúng
private|a|riêng tư, tư nhân
social|a|thuộc xã hội
society|n|xã hội; hội
culture|n|văn hóa
charity|n|từ thiện; tổ chức từ thiện
population|n|dân số
language|n|ngôn ngữ
history|n|lịch sử
historical|a|thuộc lịch sử
ancient|a|cổ đại
modern|a|hiện đại
traditional|a|truyền thống
century|n|thế kỷ
future|n|tương lai
past|a|đã qua
past|p|qua, quá
present|a|hiện tại; có mặt
present|v|trình bày, trao
present|n|món quà
recent|a|gần đây
current|a|hiện tại
previous|a|trước đó
prior|a|trước
final|a|cuối cùng
second|a|thứ hai
second|n|giây
main|a|chính
major|a|lớn, quan trọng
minor|a|nhỏ, không quan trọng
common|a|phổ biến; chung
ordinary|a|bình thường
normal|a|bình thường
regular|a|thường xuyên, đều đặn
special|a|đặc biệt
unusual|a|khác thường
strange|a|lạ
possible|a|có thể
possibly|r|có lẽ, có thể
impossible|a|không thể
available|a|có sẵn; rảnh
absolute|a|tuyệt đối
various|a|đa dạng, nhiều loại
smart|a|thông minh
wise|a|khôn ngoan
skill|n|kỹ năng
talent|n|tài năng
knowledge|n|kiến thức
experience|n|kinh nghiệm; trải nghiệm
memory|n|trí nhớ; bộ nhớ
effort|n|nỗ lực
success|n|sự thành công
mistake|n|lỗi, sai lầm
error|n|lỗi
accident|n|tai nạn
damage|n|thiệt hại, hư hỏng
danger|n|sự nguy hiểm
safe|a|an toàn
safe|n|két sắt
safety|n|sự an toàn
alert|v|cảnh báo
warn|v|cảnh báo
sudden|a|đột ngột
serious|a|nghiêm trọng, nghiêm túc
strict|a|nghiêm khắc
sensitive|a|nhạy cảm
patience|n|sự kiên nhẫn
anxiety|n|sự lo lắng
fun|n|niềm vui
funny|a|buồn cười
joke|n|chuyện đùa
dream|n|giấc mơ
mystery|n|điều bí ẩn; truyện trinh thám
activity|n|hoạt động
project|n|dự án
plan|n|kế hoạch
plan|v|lên kế hoạch
step|n|bước
level|n|mức độ
stage|n|giai đoạn; sân khấu
section|n|phần, khu vực
part|n|phần; bộ phận
piece|n|mảnh, miếng, cái
item|n|món đồ, mục
thing|n|thứ, điều
object|n|đồ vật
object|v|phản đối
kind|n|loại
kind|a|tử tế
series|n|chuỗi, loạt
version|n|phiên bản
model|n|mẫu mã; người mẫu
unit|n|đơn vị; căn hộ
base|n|nền, cơ sở
base|v|dựa trên
structure|n|cấu trúc; công trình
pattern|n|mẫu, hoa văn; quy luật
connect|v|kết nối
connection|n|sự kết nối; chuyến nối
combine|v|kết hợp
combination|n|sự kết hợp
mix|v|trộn
mixture|n|hỗn hợp
fit|v|vừa, phù hợp
match|v|khớp, phù hợp
match|n|trận đấu; sự phù hợp
belong|v|thuộc về
depend|v|phụ thuộc
count|v|đếm; tính
measure|v|đo
add|v|thêm vào
fill|v|làm đầy; điền
cover|v|che phủ; chi trả, bao gồm
wrap|v|gói, bọc
pack|v|đóng gói, xếp đồ
load|v|chất hàng
roll|v|lăn, cuộn
slide|v|trượt
slide|n|trang chiếu
tear|v|xé
shut|v|đóng
insert|v|chèn, đưa vào
remove|v|lấy ra, loại bỏ
removal|n|sự loại bỏ
hide|v|giấu
search|v|tìm kiếm
hunt|v|săn, tìm kiếm
discover|v|khám phá, phát hiện
notice|v|nhận thấy
notice|n|thông báo
describe|v|mô tả
explain|v|giải thích
suggest|v|đề xuất
discuss|v|thảo luận
report|n|báo cáo
report|v|báo cáo, tường thuật
offer|v|đề nghị, cung cấp
offer|n|lời đề nghị, ưu đãi
accept|v|chấp nhận
allow|v|cho phép
deny|v|từ chối; phủ nhận
quit|v|bỏ, nghỉ việc
resign|v|từ chức
serve|v|phục vụ
follow|v|theo sau; tuân theo
join|v|tham gia
meet|v|gặp; đáp ứng
meeting|n|cuộc họp
invite|v|mời
share|v|chia sẻ
share|n|phần; cổ phiếu
communicate|v|giao tiếp
communication|n|sự giao tiếp, liên lạc
relationship|n|mối quan hệ
support|v|hỗ trợ, ủng hộ
protect|v|bảo vệ
protection|n|sự bảo vệ
prove|v|chứng minh; tỏ ra
improve|v|cải thiện
create|v|tạo ra
develop|v|phát triển
produce|v|sản xuất
manufacture|v|sản xuất
decrease|v|giảm
increase|v|tăng
boost|v|thúc đẩy, tăng
strengthen|v|củng cố
simplify|v|đơn giản hóa
continue|v|tiếp tục
repeat|v|lặp lại
fail|v|thất bại; không làm được
hurry|v|vội vàng
rush|v|vội, làm gấp
rush|n|sự vội vã; giờ cao điểm
avoid|v|tránh
suffer|v|chịu đựng, bị
relax|v|thư giãn
imagine|v|tưởng tượng
consider|v|cân nhắc
regret|v|hối tiếc
doubt|n|sự nghi ngờ
appreciate|v|đánh giá cao, cảm kích
respect|n|sự tôn trọng
deserve|v|xứng đáng
deal|n|thỏa thuận; món hời
deal|v|(deal with) giải quyết
sound|v|nghe có vẻ
sound|n|âm thanh
voice|n|giọng nói
tone|n|giọng điệu; âm sắc
smell|n|mùi
taste|n|vị
touch|v|chạm vào
sight|n|cảnh; thị giác
view|n|quang cảnh; quan điểm
view|v|xem
scene|n|cảnh; hiện trường
scenery|n|phong cảnh
landscape|n|phong cảnh
atmosphere|n|bầu không khí
score|n|điểm số; bản nhạc
result|n|kết quả
everyone|o|mọi người
everybody|o|mọi người
everything|o|mọi thứ
everywhere|r|khắp nơi
someone|o|ai đó
somebody|o|ai đó
something|o|cái gì đó
somewhere|r|đâu đó
anyone|o|bất cứ ai
anything|o|bất cứ điều gì
anywhere|r|bất cứ đâu
anytime|r|bất cứ lúc nào
anyway|r|dù sao đi nữa
nothing|o|không có gì
nobody|o|không ai
none|o|không ai, không cái nào
elsewhere|r|ở nơi khác
whatever|o|bất cứ điều gì
another|a|một cái khác
other|a|khác
both|a|cả hai
each|a|mỗi
every|a|mọi, mỗi
most|a|hầu hết
many|a|nhiều
much|a|nhiều
more|a|nhiều hơn
some|a|một vài
any|a|bất kỳ
all|a|tất cả
because|c|bởi vì
before|p|trước, trước khi
after|p|sau, sau khi
about|p|về; khoảng
over|p|trên, hơn; qua
through|p|xuyên qua; đến hết
into|p|vào trong
by|p|bởi; trước (thời hạn); cạnh
out of order|h|hỏng, không hoạt động; sai thứ tự
out of stock|h|hết hàng
in stock|h|còn hàng
out of town|h|đi xa, không có ở thành phố
out of date|h|lỗi thời, hết hạn
up to date|h|cập nhật, mới nhất
out of service|h|ngừng phục vụ
out of print|h|không còn in nữa
in advance|h|trước, sớm hơn
in person|h|trực tiếp, đích thân
in charge of|h|phụ trách
in addition|h|ngoài ra, thêm vào đó
in addition to|h|ngoài, bên cạnh
in order to|h|để, nhằm
in case|h|phòng khi
in case of|h|trong trường hợp có
in time|h|kịp lúc
on time|h|đúng giờ
in front of|h|phía trước
in favor of|h|ủng hộ, tán thành
in spite of|h|mặc dù, bất chấp
in terms of|h|xét về mặt
in response to|h|để đáp lại
in accordance with|h|theo đúng, phù hợp với
in compliance with|h|tuân theo
in light of|h|xét tới, vì có
in the meantime|h|trong lúc chờ đợi
in general|h|nói chung
in particular|h|đặc biệt, nói riêng
in fact|h|thật ra
in total|h|tổng cộng
in detail|h|một cách chi tiết
in progress|h|đang tiến hành
in effect|h|đang có hiệu lực
in a row|h|liên tiếp; thành một hàng
in line|h|xếp hàng
in place|h|đúng chỗ; đã sẵn sàng áp dụng
in place of|h|thay cho
in the event of|h|trong trường hợp xảy ra
on behalf of|h|thay mặt
on sale|h|đang giảm giá; đang bán
on duty|h|đang trong ca trực
on schedule|h|đúng lịch
on hold|h|tạm dừng; đang giữ máy
on display|h|đang trưng bày
on foot|h|đi bộ
on vacation|h|đang đi nghỉ
on business|h|đi công tác
on average|h|trung bình
on site|h|tại chỗ
on the way|h|đang trên đường
on the other hand|h|mặt khác
on short notice|h|báo gấp, không báo trước lâu
at least|h|ít nhất
at most|h|nhiều nhất
at first|h|lúc đầu
at last|h|cuối cùng thì
at once|h|ngay lập tức; cùng một lúc
at the latest|h|muộn nhất là
at the moment|h|lúc này
at no cost|h|miễn phí
at all times|h|luôn luôn
at your convenience|h|lúc nào thuận tiện cho bạn
by mistake|h|do nhầm lẫn
by accident|h|tình cờ, vô ý
by hand|h|bằng tay
by far|h|hơn hẳn
by the way|h|nhân tiện
by the time|h|vào lúc mà
for free|h|miễn phí
for sale|h|để bán
for now|h|tạm thời lúc này
for instance|h|ví dụ
for example|h|ví dụ
under construction|h|đang xây dựng
under warranty|h|còn bảo hành
under way|h|đang tiến hành
behind schedule|h|chậm so với lịch
ahead of schedule|h|sớm hơn lịch
ahead of time|h|trước giờ
ahead of|h|trước, đi trước
prior to|h|trước khi
due to|h|do, bởi vì
owing to|h|do, bởi vì
because of|h|bởi vì
according to|h|theo
instead of|h|thay vì
regardless of|h|bất kể
except for|h|ngoại trừ
apart from|h|ngoài ra; ngoại trừ
as well|h|cũng, nữa
as well as|h|cũng như, và cả
as soon as|h|ngay khi
as long as|h|miễn là
as of|h|kể từ (ngày)
as for|h|còn về
as if|h|như thể
as a result|h|kết quả là
as a result of|h|do kết quả của
as usual|h|như thường lệ
as soon as possible|h|càng sớm càng tốt
such as|h|chẳng hạn như
so far|h|cho tới nay
so that|h|để mà
even though|h|mặc dù
even if|h|cho dù
rather than|h|thay vì, hơn là
other than|h|ngoài
more than|h|hơn
less than|h|ít hơn
no longer|h|không còn nữa
not only|h|không chỉ
right away|h|ngay lập tức
right now|h|ngay bây giờ
of course|h|dĩ nhiên
a lot of|h|nhiều
a number of|h|một số, nhiều
the number of|h|số lượng
a variety of|h|nhiều loại
a series of|h|một loạt
a couple of|h|một vài, hai
a few|h|một vài
a little|h|một chút
plenty of|h|nhiều, dồi dào
at the end of|h|ở cuối
next to|h|bên cạnh
close to|h|gần
across from|h|đối diện
along with|h|cùng với
up to|h|tối đa, cho tới
used to|h|đã từng (trước đây)
would like to|h|muốn
have to|h|phải
had better|h|nên
be able to|h|có thể
be about to|h|sắp
be supposed to|h|đáng lẽ phải; được cho là
be responsible for|h|chịu trách nhiệm về
be interested in|h|quan tâm tới
be aware of|h|biết, nhận thức được
be familiar with|h|quen thuộc với
be capable of|h|có khả năng
be likely to|h|có khả năng sẽ
be subject to|h|có thể bị, phải chịu
be available for|h|sẵn có cho; rảnh để
be satisfied with|h|hài lòng với
be known for|h|nổi tiếng vì
look for|h|tìm kiếm
look forward to|h|mong đợi
look over|h|xem qua, kiểm tra
look into|h|tìm hiểu, điều tra
look up|h|tra cứu
look after|h|trông nom
look at|h|nhìn vào, xem
look like|h|trông giống
fill out|h|điền (đơn)
fill in|h|điền vào; làm thay
fill up|h|đổ đầy
turn on|h|bật
turn off|h|tắt
turn down|h|từ chối; vặn nhỏ
turn in|h|nộp
turn out|h|hóa ra
turn left|h|rẽ trái
turn right|h|rẽ phải
set up|h|lắp đặt, sắp xếp
set aside|h|để dành
pick up|h|đón; lấy; nhặt lên
drop off|h|để lại, giao; cho xuống xe
put off|h|hoãn lại
put on|h|mặc vào, đeo vào
put away|h|cất đi
put together|h|lắp ráp; tập hợp
call off|h|hủy bỏ
call back|h|gọi lại
carry out|h|thực hiện
carry on|h|tiếp tục
come up with|h|nghĩ ra
come across|h|tình cờ gặp
come in|h|đi vào; có (nhiều loại)
check in|h|làm thủ tục nhận phòng, lên máy bay
check out|h|trả phòng; mượn (sách); xem thử
check with|h|hỏi lại (ai đó)
find out|h|tìm ra, biết được
figure out|h|tìm ra, hiểu ra
work out|h|giải quyết; tập thể dục
work on|h|làm, xử lý
run out of|h|hết, cạn
run out|h|hết, cạn
run into|h|tình cờ gặp; đụng phải
take off|h|cất cánh; cởi ra; nghỉ làm
take over|h|tiếp quản
take part in|h|tham gia
take place|h|diễn ra
take care of|h|lo liệu, chăm sóc
take advantage of|h|tận dụng
take into account|h|tính đến
take out|h|lấy ra; mua mang về
take down|h|gỡ xuống; ghi lại
take apart|h|tháo rời
take notes|h|ghi chép
take a break|h|nghỉ giải lao
take a look|h|xem qua
take a seat|h|ngồi xuống
take turns|h|thay phiên nhau
make sure|h|bảo đảm, kiểm tra cho chắc
make a reservation|h|đặt chỗ
make an appointment|h|đặt lịch hẹn
make a decision|h|đưa ra quyết định
make up for|h|bù lại
make use of|h|sử dụng
give up|h|từ bỏ
give away|h|tặng, cho đi
give a presentation|h|thuyết trình
hand in|h|nộp
hand out|h|phát
go over|h|xem lại, xem xét
go ahead|h|cứ làm đi, tiến hành
go through|h|xem kỹ; trải qua
go with|h|chọn; hợp với
get to|h|đến; được làm
get in touch with|h|liên lạc với
get off|h|xuống (xe buýt, tàu)
get on|h|lên (xe buýt, tàu)
get rid of|h|bỏ, loại bỏ
get back to|h|trả lời lại
keep in mind|h|ghi nhớ
keep track of|h|theo dõi
keep up with|h|theo kịp
sign up for|h|đăng ký
sign up|h|đăng ký
sign in|h|đăng nhập; ký tên khi vào
show up|h|xuất hiện, có mặt
show around|h|dẫn đi tham quan
shut down|h|đóng cửa, tắt máy
break down|h|bị hỏng; chia nhỏ
bring up|h|nêu ra
point out|h|chỉ ra
rely on|h|dựa vào
depend on|h|tùy thuộc vào
deal with|h|xử lý, giải quyết
focus on|h|tập trung vào
consist of|h|gồm có
participate in|h|tham gia
apply for|h|nộp đơn xin
apply to|h|áp dụng cho; nộp đơn tới
result in|h|dẫn đến
result from|h|do, bắt nguồn từ
refer to|h|tham khảo; nói đến
belong to|h|thuộc về
lead to|h|dẫn đến
pay for|h|trả tiền cho
pay attention to|h|chú ý tới
wait for|h|chờ
wait in line|h|xếp hàng chờ
ask for|h|xin, yêu cầu
switch to|h|chuyển sang
stop by|h|ghé qua
back up|h|sao lưu; ủng hộ
hang up|h|cúp máy; treo lên
hold on|h|chờ máy, chờ một chút
throw away|h|vứt đi
clean up|h|dọn dẹp
wrap up|h|kết thúc; gói lại
speak with|h|nói chuyện với
lay off|h|cho nghỉ việc
narrow down|h|thu hẹp lại
move in|h|dọn vào
move out|h|dọn đi
get along with|h|hòa hợp với
free of charge|h|miễn phí
sold out|h|đã bán hết
fully booked|h|đã kín chỗ
parking lot|h|bãi đậu xe
job opening|h|vị trí đang tuyển
job interview|h|phỏng vấn xin việc
business trip|h|chuyến công tác
business hours|h|giờ làm việc
business card|h|danh thiếp
credit card|h|thẻ tín dụng
customer service|h|dịch vụ khách hàng
human resources|h|phòng nhân sự
sales representative|h|nhân viên bán hàng
sales figures|h|số liệu bán hàng
press release|h|thông cáo báo chí
press conference|h|buổi họp báo
board of directors|h|hội đồng quản trị
board meeting|h|cuộc họp hội đồng quản trị
training session|h|buổi đào tạo
trade show|h|hội chợ thương mại
job fair|h|hội chợ việc làm
cover letter|h|thư xin việc
deadline for|h|hạn chót cho
due date|h|ngày đến hạn
expiration date|h|ngày hết hạn
office supplies|h|văn phòng phẩm
gift certificate|h|phiếu quà tặng
round trip|h|chuyến khứ hồi
boarding pass|h|thẻ lên máy bay
conference room|h|phòng họp
conference call|h|cuộc gọi nhiều người
public transportation|h|phương tiện công cộng
traffic jam|h|kẹt xe
state of the art|h|hiện đại nhất
word of mouth|h|truyền miệng
upside down|h|lộn ngược
side by side|h|cạnh nhau
one another|h|lẫn nhau
each other|h|lẫn nhau
`.trim();
