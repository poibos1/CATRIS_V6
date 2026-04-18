# 🚀 Catris Game 배포 가이드 (GitHub + Render + Firebase)

이 가이드를 따라 하시면 10분 안에 게임을 전 세계에 배포할 수 있습니다.

---

### **1. Firebase 설정 (데이터베이스 및 인증)**
1. [Firebase Console](https://console.firebase.com/) 접속 -> **프로젝트 추가**
2. **Build > Firestore Database** 클릭 -> **데이터베이스 만들기**
   - 위치: `asia-east1` (또는 가까운 지역)
   - 보안 규칙: **테스트 모드**로 시작 (나중에 `firestore.rules`로 덮어쓰기)
3. **Build > Authentication** 클릭 -> **Get Started**
   - **Sign-in method** 탭 -> **Google** 활성화
   - **Anonymous** 활성화 (게스트 플레이어용)
4. **Project Settings (톱니바퀴) > General** -> 하단의 **Web App** 아이콘 클릭하여 앱 등록
5. 제공되는 `firebaseConfig` 객체 내용을 `firebase-applet-config.json` 파일에 작성합니다.

---

### **2. GitHub에 코드 올리기**
1. GitHub에서 새로운 **Public Repository**를 생성합니다.
2. 현재 코드를 해당 저장소에 `push` 합니다.

---

### **3. Render.com 배포 설정**
1. [Render.com](https://render.com/) 접속 -> **New + > Web Service** 클릭
2. 방금 만든 GitHub 저장소를 연결합니다.
3. **Settings**를 다음과 같이 입력합니다:
   - **Runtime**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
4. **Environment Variables** 메뉴에서 다음 변수들을 **반드시** 추가합니다 (가장 중요):
   - `NODE_ENV`: `production`
   - `PORT`: `3000`
   - `FIREBASE_API_KEY`: (Firebase 앱 설정의 apiKey)
   - `FIREBASE_AUTH_DOMAIN`: (Firebase 앱 설정의 authDomain)
   - `FIREBASE_PROJECT_ID`: (Firebase 앱 설정의 projectId)
   - `FIREBASE_STORAGE_BUCKET`: (Firebase 앱 설정의 storageBucket)
   - `FIREBASE_MESSAGING_SENDER_ID`: (Firebase 앱 설정의 messagingSenderId)
   - `FIREBASE_APP_ID`: (Firebase 앱 설정의 appId)
   - `FIREBASE_DATABASE_ID`: (기본값인 경우 `(default)` 입력)
   - `VITE_FIREBASE_API_KEY`: (위와 동일 - 클라이언트 빌드용)
   - `VITE_FIREBASE_AUTH_DOMAIN`: (위와 동일)
   - `VITE_FIREBASE_PROJECT_ID`: (위와 동일)
   - `VITE_FIREBASE_STORAGE_BUCKET`: (위와 동일)
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`: (위와 동일)
   - `VITE_FIREBASE_APP_ID`: (위와 동일)
   - `VITE_FIREBASE_DATABASE_ID`: (위와 동일)

---

### **4. Firebase 도메인 승인 (중요)**
1. **Firebase Console > Authentication > Settings > Authorized Domains**로 이동합니다.
2. **Add Domain**을 클릭하고 Render.com에서 제공한 앱 URL(예: `catris-game.onrender.com`)을 추가합니다.
   - 이 설정을 하지 않으면 구글 로그인이 작동하지 않습니다.

---

### **6. 빌드 에러 해결 (Troubleshooting)**
만약 Render.com에서 `@tailwindcss/vite` 또는 `vite: not found` 에러가 발생한다면 다음을 확인하세요:
1. **Build Command**: Render 설정에서 Build Command를 `npm run build`로 설정하세요. (이미 `package.json`에 `npm install`이 포함되어 있습니다.)
2. **Clear Build Cache**: Render 대시보드에서 **Manual Deploy > Clear Build Cache & Deploy**를 선택하여 깨끗한 상태에서 다시 빌드하세요.
3. **Node Version**: Render 설정에서 Node Version이 `20` 이상인지 확인하세요.

---

### **7. 완료!**
Render.com에서 배포가 완료되면 제공되는 URL로 접속하여 게임을 즐기세요.
랭킹 데이터는 Firebase Console의 Firestore 대시보드에서 실시간으로 확인할 수 있습니다.
