// URL โมเดลที่คุณ Train ไว้
const URL = "https://teachablemachine.withgoogle.com/models/mmJfSfSW2/";

// ฐานข้อมูลพิกัด
const nongnoochData = {
  "กระถาง": { loc: "📍 โซนสวนกระถาง (Pottery Garden)", img: "images/pot.jpg" },
  "ไดโนเสาร์": { loc: "📍 หุบเขาไดโนเสาร์ (Dinosaur Valley)", img: "images/dino.jpg" },
  "ตะบองเพชร": { loc: "📍 สวนกระบองเพชร (Cactus Garden)", img: "images/cactus.jpg" },
  "บอนไซ": { loc: "📍 สวนบอนไซ (Bonsai Garden)", img: "images/bonsai.jpg" },
  "ฟลามิงโก้": { loc: "📍 สวนฟลามิงโก้ (Flamingo Garden)", img: "images/flamingo.jpg" },
  "รูปปั้นหมีแพนด้า": { loc: "📍 ทางเดินประติมากรรมสัตว์", img: "images/panda.jpg" },
  "อียิปต์": { loc: "📍 สวนอียิปต์ (Egyptian Garden)", img: "images/egypt.jpg" }
};

let model, webcam, maxPredictions;
let isWebcamMode = false;

// ฟังก์ชันสำหรับ "ปิดกล้อง" และล้างค่าหน้าจอ
function stopWebcam() {
    isWebcamMode = false;
    if (webcam) {
        webcam.stop();
        webcam = null;
    }
    const container = document.getElementById("webcam-container");
    if (container) {
        container.innerHTML = "";
        container.style.display = "none";
    }
    
    const startBtn = document.getElementById("start-btn");
    if (startBtn) {
        startBtn.style.display = "inline-block";
        startBtn.innerText = "เริ่มกล้องสแกน";
    }
}

// 1. เริ่มใช้งานกล้อง
async function initWebcam() {
    document.getElementById("image-preview-container").style.display = "none";
    isWebcamMode = true;
    document.getElementById("start-btn").innerText = "กำลังโหลด...";
    
    if(!model) model = await tmImage.load(URL + "model.json", URL + "metadata.json");
    maxPredictions = model.getTotalClasses();

    webcam = new tmImage.Webcam(400, 400, true);
    await webcam.setup({ facingMode: "environment" }); // ใช้กล้องหลังมือถือ
    await webcam.play();
    
    document.getElementById("webcam-container").innerHTML = "";
    document.getElementById("webcam-container").appendChild(webcam.canvas);
    document.getElementById("webcam-container").style.display = "flex";
    document.getElementById("start-btn").style.display = "none";
    
    window.requestAnimationFrame(loop);
}

async function loop() {
    if(isWebcamMode && webcam) {
        webcam.update();
        await predict(webcam.canvas);
        window.requestAnimationFrame(loop);
    }
}

// 2. จัดการรูปภาพที่อัปโหลด
async function handleImageUpload(event) {
    stopWebcam();
    const file = event.target.files[0];
    if(!file) return;

    const img = document.getElementById("image-preview");
    img.src = window.URL.createObjectURL(file);
    document.getElementById("image-preview-container").style.display = "flex";

    if(!model) model = await tmImage.load(URL + "model.json", URL + "metadata.json");
    img.onload = async () => await predict(img);
}

// 3. ฟังก์ชันทำนาย
async function predict(imageElement) {
    const prediction = await model.predict(imageElement);
    let topVal = 0;
    let topClass = "";

    for (let i = 0; i < model.getTotalClasses(); i++) {
        if (prediction[i].probability > topVal) {
            topVal = prediction[i].probability;
            topClass = prediction[i].className;
        }
    }

    const prob = (topVal * 100).toFixed(0);
    const info = nongnoochData[topClass];

    // เงื่อนไข: ถ้าความแม่นยำสูงพอ (> 70%) และมีข้อมูลในฐานข้อมูล
    if (topVal > 0.7 && info) {
        document.getElementById("label-name").innerText = topClass;
        document.getElementById("confidence-val").innerText = "ความแม่นยำ: " + prob + "%";
        document.getElementById("fill").style.width = prob + "%";
        document.getElementById("location-info").innerText = info.loc;
        document.getElementById("zone-map").src = info.img;
        document.getElementById("zone-map").style.display = "block";
    } 
    // ถ้าไม่ใช่สิ่งที่กำหนด หรือความแม่นยำต่ำ
    else {
        document.getElementById("label-name").innerText = "รอการประมวลผล...";
        document.getElementById("location-info").innerText = "กำลังสแกนหาตำแหน่ง...";
        document.getElementById("zone-map").style.display = "none";
        document.getElementById("confidence-val").innerText = "กำลังวิเคราะห์: " + prob + "%";
        document.getElementById("fill").style.width = prob + "%";
    }
}

// ฟังก์ชัน Reset
function resetAll() {
    stopWebcam();
    document.getElementById("image-preview-container").style.display = "none";
    document.getElementById("image-preview").src = "";
    document.getElementById("label-name").innerText = "รอการประมวลผล...";
    document.getElementById("location-info").innerText = "";
    const zoneMap = document.getElementById("zone-map");
    zoneMap.src = "";
    zoneMap.style.display = "none";
    document.getElementById("fill").style.width = "0%";
    document.getElementById("confidence-val").innerText = "ความแม่นยำ: 0%";
}