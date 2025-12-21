const scrape = (intervalId) => {
    const csrf = document.querySelector('input[name="_csrf"]')?.value;
    const regNum = document.querySelector('input[name="authorizedID"], #authorizedID')?.value;

    if (csrf && regNum) {
        clearInterval(intervalId);
        window.postMessage({
            type: "GET_ATTENDANCE",
            payload: { crsf: csrf, regNum: regNum }
        }, "*");
    }
}

window.addEventListener("load", () => {
    const startScraping = setInterval(() => {
        scrape(startScraping);
    }, 1000);
});
window.addEventListener("message",(e)=>
{
    if(e.source !== window)return;
    if(e.data.type==="ATTENDANCE_PACKAGE")
    {
        // console.log(e.data.payload);
        processShowAttendanceOnHomePage(e.data.payload);
    }
})

function processShowAttendanceOnHomePage(attendanceTable)
{
    //will be parsed in the future
    const customTable=document.createElement("div");
    customTable.id="attendance-view-on-homepage";
    document.getElementById("b5wrapper").prepend(customTable);
    customTable.innerHTML=attendanceTable;
    const parsePlaceHolder=document.createElement("div");
    parsePlaceHolder.innerHTML =attendanceTable;
    const rows=parsePlaceHolder.querySelectorAll("tr");
    rows.forEach(row => {
        const columns=row.querySelectorAll("td");
        columns.forEach((column,columncount) => {
            console.log(columncount);
        });
    });
}