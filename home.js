

const scrapeAndCall = (intervalId) => {
    const csrf = document.querySelector('input[name="_csrf"]')?.value;
    const regNum = document.querySelector('input[name="authorizedID"], #authorizedID')?.value;
    console.log(`called with ${csrf} and ${regNum}`);
    if (csrf && regNum) {
        clearInterval(intervalId);
        window.postMessage({
            type: "GET_ATTENDANCE",
            payload: { crsf: csrf, regNum: regNum }
        }, "*");
    }
}

window.addEventListener("load",()=>
{
    const intervalId=setInterval(() => {
        scrapeAndCall(intervalId);
    }, 100);
})
const checkIfHome=(records,observer)=>
    {
        // console.log(records);
        const homeExclusiveElement=document.getElementById("course-data");
        if(homeExclusiveElement==null || homeExclusiveElement.classList.contains("refurbished"))return;
        
        console.log("currently in HomePage");
        homeExclusiveElement.classList.add("refurbished");
        const intervalId=setInterval(()=>{scrapeAndCall(intervalId)},250);
    }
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
    console.log("attendance render triggered");
    const customTable=processRestructureAttendance(attendanceTable);
    const displayElement=document.getElementById("course-data");
    displayElement.innerHTML="";
    displayElement.prepend(customTable);
}
const homeChecker=new MutationObserver(checkIfHome);
homeChecker.observe(document,{childList:true,subtree:true});

//function to restructure the recieved timetable data into readable data
function processRestructureAttendance(table)
{
    const placeHolder=document.createElement("div");
    const finishedTable=document.createElement("table");
    const output=document.createElement("div");
    const heading=document.getElementById("course-data").querySelector(".card-header.d-flex.flex-column.flex-md-row.primaryBorderTop");
    heading.querySelector("span").textContent="CURRENT SEMESTER ATTENDANCE DETAIL";
    placeHolder.innerHTML=table;
    output.classList.add("table-responsive","card-body","small","courseData","overflow-scroll");
    output.innerHTML="";
    output.appendChild(heading);
    output.appendChild(finishedTable);
    finishedTable.setAttribute("style","background-color: #fff; border: 1px solid #ddd; font-size: 12px; padding: 4px; text-align: center;");
    finishedTable.classList.add("table","table-sm","table-hover","table-borderless");
    finishedTable.innerHTML=`
    <thead>
        <tr Style="background-color: #958383ff; color: #fff;">											
            <th style="vertical-align: middle; text-align: center; border-right: 1px solid #b2b2b2; padding: 5px;">Course</th>												
            <th style="vertical-align: middle; text-align: center; border-right: 1px solid #b2b2b2; padding: 5px;">Attended Classes</th>												
            <th style="vertical-align: middle; text-align: center; border-right: 1px solid #b2b2b2; padding: 5px;">Total Classes</th>
            <th style="vertical-align: middle; text-align: center; border-right: 1px solid #b2b2b2; padding: 5px;">Attendance Percentage</th>
            <th style="vertical-align: middle; text-align: center; border-right: 1px solid #b2b2b2; padding: 5px;">Status</th>
        </tr>
    </thead>`
    const rows=placeHolder.querySelectorAll("tr");
    rows.forEach((row,rowCount) => {
        if(rowCount===0)return;
        const columns=row.querySelectorAll("td");
        if(columns.length === 1)return;
        const courseId=columns[1].textContent;
        const courseName=columns[2].textContent;
        const attendedClasses=columns[9].textContent;
        const totalClasses=columns[10].textContent;
        const attendancePercentage=columns[11].textContent;
        row.innerHTML="";
        for(let i=0;i<5;i++)
        {
            const column=document.createElement("td");
            column.setAttribute("style","vertical-align: middle; border: 1px solid #b2b2b2; padding: 5px;");
            let placeHolderHTML;
            switch(i)
            {
                case 0:
                    placeHolderHTML=`${courseId}-${courseName}`;
                    break;
                case 1:
                    placeHolderHTML=attendedClasses;
                    break;
                case 2:
                    placeHolderHTML=totalClasses;
                    break;
                case 3:
                    placeHolderHTML=attendancePercentage;
                    break;
                default:
                    const intAP=parseFloat(attendancePercentage);
                    if(intAP===100)
                    {
                        placeHolderHTML=" &#129299; NERD";
                    }else if(intAP>75)
                    {
                        const classNumber=Math.floor(((attendedClasses/3)*4)-totalClasses);
                        if(classNumber!==0){
                            placeHolderHTML=`<span class="text-success fw-bold">can skip ${classNumber}</span>`;
                        }
                        else{
                            placeHolderHTML=`<span class="text-success fw-bold">you cannot skip </span>`;
                        }
                    }
                    else if(intAP===75)
                    {
                        placeHolderHTML=`<span class="text-success fw-bold">Perfect Attendance</span>`;
                    }
                    else
                    {
                        const classNumber=Math.floor(((parseInt(totalClasses)-parseInt(attendedClasses))*4)-parseInt(totalClasses));
                        placeHolderHTML=`<span class="text-danger fw-bold">need ${classNumber} class</span>`;
                    }
            }
            column.innerHTML=`<p style="margin: 0px;">${placeHolderHTML}</p>`;
            row.appendChild(column);
        }
        finishedTable.appendChild(row);
    });
    return output;
    return null;
}

