window.addEventListener("message", (e) => {
    if (e.source !== window) return;
    if (e.data.type !== "GET_ATTENDANCE") return;
    
    const data = e.data.payload;
    
    chrome.runtime.sendMessage({
        action: "fetchAttendance",
        csrf: data.crsf,
        authId: data.regNum,
        semId: "CH20252605" 
    }, (response) => {
        if (response?.success) {
            // console.log(response.data);
            window.postMessage({
                type:"ATTENDANCE_PACKAGE",
                payload:response.data
            },"*");
        } else {
            console.error(response?.error);
        }
    });
});