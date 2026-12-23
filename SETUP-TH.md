# ตั้งค่า FUEL บน Vercel (ฟรี)

โค้ด FUEL อยู่ใน GitHub repo `fuel` แล้ว Vercel จะดึงจาก GitHub เอง ทุกครั้งที่ Claude แก้โค้ดใน repo แอปจะอัปเดตเองโดยไม่ต้องอัปไฟล์

## 1. นำโปรเจกต์เข้า Vercel
1. เข้า vercel.com (เข้าสู่ระบบด้วย GitHub)
2. กด **Add New...** > **Project**
3. ที่ **Import Git Repository** หา `fuel` > กด **Import** (ถ้าไม่เห็น กด **Adjust GitHub App Permissions** แล้วเลือก repo `fuel`)
4. **Framework Preset** เลือก **Other** ไม่ต้องแก้อย่างอื่น

## 2. ใส่ key ทั้ง 5 ตัว (หน้าเดียวกัน ก่อนกด Deploy)
กดเปิด **Environment Variables** แล้วใส่ทีละตัว (Key ช่องซ้าย Value ช่องขวา กด **Add** ทุกครั้ง):

| Key | Value |
|---|---|
| `SYNC_KEY` | รหัสยาวๆ อย่างน้อย 32 ตัวอักษร ใช้ตัวเดิมจาก Netlify ได้ |
| `GEMINI_API_KEY` | key จาก Google AI Studio ตัวเดิม |
| `NOTION_TOKEN` | secret ของ integration `FUEL` ใน Notion (ขึ้นต้นด้วย `ntn_`) |
| `NOTION_PAGE_ID` | ID ของหน้า "Water and Calories tracking" (ใน SETUP-TH.md ที่ Claude ส่งให้) |
| `NOTION_SPEND_PAGE_ID` | ID ของหน้า "Weekly spending" (ใน SETUP-TH.md ที่ Claude ส่งให้) |

แล้วกด **Deploy**

## 3. เพิ่มที่เก็บบันทึก (Upstash Redis แบบฟรี)
1. เข้าโปรเจกต์ `fuel` > แท็บ **Storage**
2. กด **Create Database** (หรือ Browse Marketplace) > เลือก **Upstash** > **Redis** > **Continue**
3. เลือกแผน **Free** > ตั้งชื่อ `fuel` > **Create**
4. ถ้าถามให้เชื่อมกับโปรเจกต์ เลือก `fuel` > **Connect** (Vercel จะใส่ค่า `KV_REST_API_URL` และ `KV_REST_API_TOKEN` ให้เอง)

## 4. Deploy อีกรอบให้ค่าใหม่มีผล
1. แท็บ **Deployments** > อันบนสุด > ปุ่ม **⋯** > **Redeploy** > **Redeploy**

## 5. เปิดแอปในมือถือ
1. แท็บ **Overview** > กดที่อยู่แบบ `fuel-xxxx.vercel.app`
2. iPhone/iPad: ปุ่มแชร์ > **เพิ่มไปยังหน้าจอโฮม** / Android: เมนู > **เพิ่มไปยังหน้าจอหลัก**
3. เปิด FUEL จากไอคอน > **⚙️** > ใส่ `SYNC_KEY` > **Save**
4. ทดสอบ: พิมพ์ `1 can of Coke Zero 20 baht` แล้วกด ➤

ถ้าขึ้นว่า "FUEL's storage (Upstash Redis) isn't connected in Vercel yet" ให้ทำข้อ 3 แล้วข้อ 4 อีกครั้ง

## ข้อควรรู้
- แผน Hobby ของ Vercel ฟรีสำหรับใช้ส่วนตัว และ Upstash มีแผนฟรี ใช้คนเดียวเพียงพอ
- ข้อมูลยังลง Notion หน้าเดิม เมื่อบันทึกใน FUEL แล้ว ไม่ต้องบอก Claude ในแชตซ้ำ
- Gemini แบบฟรี: Google อาจนำรูป เสียง และข้อความไปใช้ปรับปรุงบริการ อย่าถ่ายรูปที่มีข้อมูลคนไข้หรือเอกสารงานติดมา
