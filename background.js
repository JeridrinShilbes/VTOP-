chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "fetchAttendance") {
        (async () => {
            try {
                const url = "https://vtopcc.vit.ac.in/vtop/processViewStudentAttendance";
                const formData = new URLSearchParams();
                formData.append("_csrf", request.csrf);
                formData.append("semesterSubId", request.semId);
                formData.append("authorizedID", request.authId);
                formData.append("x", new Date().toUTCString());

                const response = await fetch(url, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                        "X-Requested-With": "XMLHttpRequest",
                        "Referer": "https://vtopcc.vit.ac.in/vtop/content",
                        "Origin": "https://vtopcc.vit.ac.in"
                    },
                    body: formData.toString()
                });

                if (!response.ok) throw new Error(response.status);
                const html = await response.text();
                sendResponse({ success: true, data: html });
            } catch (err) {
                sendResponse({ success: false, error: err.message });
            }
        })();
        return true; 
    }
    else if (request.action === "fetchTimeTable") {
        (async () => {
            try {
                const params = `_csrf=${request.csrf}&semesterSubId=${request.semId}&authorizedID=${request.authId}&x=${new Date().toUTCString()}`;

                const response = await fetch("https://vtopcc.vit.ac.in/vtop/processViewTimeTable", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded",
                        "X-Requested-With": "XMLHttpRequest"
                    },
                    body: params,
                    credentials: "include"
                });

                if (!response.ok) {
                    throw new Error(`Server responded with ${response.status}`);
                }

                const html = await response.text();
                sendResponse({ success: true, data: html });

            } catch (error) {
                console.error("Background Fetch Error:", error);
                sendResponse({ success: false, error: error.message });
            }
        })();

        return true; 
    }
    else if (request.action === "fetchAttendancePerClass") {
        (async () => {
            try {
                console.log("fetch attempt for detailed attendace");
                const url = "https://vtopcc.vit.ac.in/vtop/processViewAttendanceDetail";
                const formData = new URLSearchParams();
                formData.append("_csrf", request.csrf);
                formData.append("classId", request.classId);
                formData.append("slotName", request.slotName);
                formData.append("authorizedID", request.authId);
                formData.append("x", new Date().toUTCString());

                const response = await fetch(url, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                        "X-Requested-With": "XMLHttpRequest"
                    },
                    body: formData.toString()
                });

                if (!response.ok) throw new Error(`Detail fetch failed: ${response.status}`);
                const html = await response.text();
                sendResponse({ success: true, data: html });
            } catch (err) {
                sendResponse({ success: false, error: err.message });
            }
        })();
    return true;
    }
    else if (request.action === "fetchSemId") {
        (async () => {
            try {
                const url = "https://vtopcc.vit.ac.in/vtop/academics/common/StudentTimeTableChn"; 
                const formData = new URLSearchParams();
                formData.append("_csrf", request.csrf);
                formData.append("authorizedID", request.authId);
                formData.append("x", new Date().toUTCString());

                const response = await fetch(url, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                        "X-Requested-With": "XMLHttpRequest",
                        "Referer": "https://vtopcc.vit.ac.in/vtop/content",
                        "Origin": "https://vtopcc.vit.ac.in"
                    },
                    body: formData.toString()
                });

                if (!response.ok) throw new Error(response.status);
                const html = await response.text();
                sendResponse({ success: true, data: html });
            } catch (err) {
                sendResponse({ success: false, error: err.message });
            }
        })();
        return true; 
    }
});