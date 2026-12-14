// LabTech Nexus LIMS — Google Apps Script 網頁託管版 Code.gs
// 網頁前端單檔從 Google Drive 讀取，所有資料庫與附件操作直接連接現有 LabTech Apps Script Bridge 及 Google Drive

const HTML_FILE_ID = '1_2fJyu2t9eRJMLl5SQcbQclLr785wOt7';

function doGet() {
  const htmlText = DriveApp.getFileById(HTML_FILE_ID).getBlob().getDataAsString('UTF-8');
  return HtmlService.createHtmlOutput(htmlText)
    .setTitle('LabTech Nexus LIMS')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

