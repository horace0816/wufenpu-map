# 五分埔商圈商家地圖

這是一個可發布到網路的靜態商家地圖，支援手機 Android、iOS 與 PC 瀏覽器。

## 使用方式

1. 發布到網站主機後，用瀏覽器開啟網址。
2. 在搜尋框輸入商家名稱、地址或分類。
3. 點選左側結果，地圖會移到對應位置。
4. 點選地圖標記，可用 Google 地圖開啟導航。

## 新增商家

編輯 `merchants.csv`，每一列代表一個商家：

```csv
id,name,category,address,lat,lng,phone,note
6,商家名稱,服飾,台北市信義區永吉路...,25.04690,121.58010,02-0000-0000,備註
```

`lat` 與 `lng` 是緯度與經度。發布前建議用 Google 地圖或其他地圖服務核對每間店的位置。

## 發布到網路

這個專案沒有後端程式，可以直接部署到：

- GitHub Pages
- Netlify
- Vercel
- 自己的網站主機

只要把 `index.html`、`styles.css`、`app.js`、`merchants.csv` 放在同一個資料夾並上傳，使用者點網址就能開啟。若直接在電腦上雙擊 `index.html`，瀏覽器可能不允許讀取 `merchants.csv`，頁面會先顯示內建示範資料；正式上傳後會讀取 CSV。
