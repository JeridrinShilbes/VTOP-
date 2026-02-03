window.addEventListener("message", (e) => {
    if (e.source !== window) return;
    if (e.data.type === "getAttendance")
    {  
        const data = e.data.payload;
        chrome.runtime.sendMessage({
            action: "fetchAttendance",
            csrf: data.crsf,
            authId: data.regNum,
            semId: data.semester 
        }, (response) => {
            if (response?.success) {
                window.postMessage({
                    type:"ATTENDANCE_PACKAGE",
                    payload:response.data
                },"*");
            } else {
                console.error(response?.error);
            }
        });
    }else  if (e.data.type === "getTimeTable")
    {
        const data = e.data.payload;
        chrome.runtime.sendMessage({
            action: "fetchTimeTable",
            csrf: data.crsf,
            authId: data.regNum,
            semId: data.semester
        }, (response) => {
            if (response?.success) {
                window.postMessage({
                    type:"TIME_TABLE_PACKAGE",
                    payload:response.data
                },"*");
            } else {
                console.error(response?.error);
            }
        });
    }
    else if(e.data.type==="getAttendancePerClass")
    {
        const data = e.data.payload;
        chrome.runtime.sendMessage({
            action: "fetchAttendancePerClass",
            csrf: data.crsf,
            authId: data.regNum,
            slotName: data.slot,
            classId: data.class 
        }, (response) => {
            if (response?.success) {
                window.postMessage({
                    type:"attendancePerClass",
                    payload:response.data
                },"*");
            } else {
                console.error(response?.error);
            }
        });
    }
    else if(e.data.type==="getSemId")
    {
        console.log("semid relayed");
        const data = e.data.payload;
        chrome.runtime.sendMessage({
            action: "fetchSemId",
            csrf: data.crsf,
            authId: data.regNum
        }, (response) => {
            if (response?.success) {
                console.log("semid reciever");
                window.postMessage({
                    type:"semIDPackage",
                    payload:response.data
                },"*");
            } else {
                console.log(response?.error);
            }
        });
    }
    else if(e.data.type==="saveTheme")
    {
        console.log("theme saving called");
        chrome.storage.local.set({theme:e.data.payload.T});
    }
});
        console.log("theme setting relayed");
        chrome.storage.local.get(['theme'],(result)=>
        {
            const defaultTheme=window.matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';
            const finalTheme=result.theme||defaultTheme;
            window.postMessage({
                type:"themePackage",
                payload:finalTheme
            },"*");
        });