import React from "react";
import "./Refacto.css";
 
export default function Refacto() {
  return (
<div className="container">
      {/* Header Row */}
<div className="row1">
<div className="logo-image">
<img src="static/SAMSAN_Logo-removebg-preview.png" alt="Logo" />
</div>
<div className="title">
<h1>
<span role="img" aria-label="robot">
              🤖
</span>{" "}
            RefactoFlow
</h1>
</div>
<div className="spacer" />
</div>
 
      {/* Main Row */}
<div className="row2">
        {/* Column 1 - Upload Panel */}
<div className="column left-column">
<button onClick={() => document.getElementById("cFile").click()}>
            📄 Upload C File
</button>
<input type="file" id="cFile" accept=".c,.txt" hidden />
 
          <div className="highlight">
<span id="cFileName"></span>
<span id="toggleCView" className="eye-icon">
              👁️
</span>
</div>
<div id="cFileContentBox" className="file-content-box"></div>
 
          <button onClick={() => document.getElementById("hFolder").click()}>
            📁 Upload Header Folder
</button>
<input type="file" id="hFolder" webkitdirectory="true" multiple hidden />
<div id="hFolderList" className="folder-files"></div>
 
          <select className="blue-select" id="uploadedCFiles">
<option value="">--Select File For Testcase Generation--</option>
</select>
 
          <div id="testCaseOutput1"></div>
 
          <button>Process</button>
 
          <label id="Select_Function" className="form-label">
            Select Function
</label>
<select id="functionSelect" className="blue-select"></select>
 
          <div className="button-container">
<button id="selectFunctionBtn">RUN</button>
</div>
 
          <input type="file" id="hFile" accept=".h" hidden />
<div className="highlight">
<span id="hFileName"></span>
<span id="togglehView" className="eye-icon">
              👁️
</span>
</div>
<div id="hFileContentBox" className="file-content-box"></div>
 
          <div className="button-container">
<button id="DebugBtn">Debug</button>
</div>
 
          <input
            type="file"
            id="excelFiles"
            webkitdirectory="true"
            multiple
            hidden
          />
<div className="button-container">
<button id="Updateexcel">Upload Dummy ExcelSheet</button>
</div>
</div>
 
        {/* Column 2 - Output */}
<div className="column">
<h4 id="testCaseHeading" className="highlight">
<span id="selectedFilename" style={{ color: "limegreen" }}></span>
</h4>
<div id="spinner">Loading...</div>
<div id="testCaseOutput"></div>
<div id="progressBarContainer">
<div id="progressBar"></div>
</div>
<img
            id="loadingGif"
            src="static/genrativeai.gif"
            alt="Loading..."
          />
<div id="error-output"></div>
</div>
 
        {/* Column 3 - Tables */}
<div className="column">
<div id="tables-container"></div>
</div>
</div>
</div>
  );
}
