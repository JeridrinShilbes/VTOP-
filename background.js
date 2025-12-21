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
});