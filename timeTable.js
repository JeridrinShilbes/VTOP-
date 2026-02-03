

//fucntion to navigate the current page its on
const pageContextFinder=(records,observer)=>
    {
    // console.log(records);
    // console.log(document.querySelector(".box-title"));
    const topHeader=document.querySelector(".card-header.primaryBorderTop");
    if(topHeader==null)return;
    if(topHeader.textContent.trim()==="Time Table")
        {
            console.log("currently in timetable page");
            processSelectLatestSem();
            if(document.getElementById("timeTableStyle")!=null && document.querySelector(".refurbished")==null)
            {
                // console.log(records[0].target.name);
        
                restructureTimeTable();
                return;
            }
        }
    
}

//function to map out all course name to course code
function mapCourseNameToCode(){
    const courseDetailTable=document.querySelector("[class='form-group table-responsive col-sm-12 row']");
    const rows=courseDetailTable.querySelectorAll("tbody tr");

    // set and find the reference table to later use to match course codes to coursenames
    const referenceTable=new Map();
    rows.forEach((row,rowindex)=>
    {
        if(rowindex<1)return;
        const column=row.querySelectorAll("td");
        if(column.length<2)return;
        const courseNameRAW=column[2].textContent.replaceAll("\t","");
        const parsedCourseName=courseNameRAW.split("-");
        const courseCode=parsedCourseName[0].trim();
        const courseName=parsedCourseName[1].split("\n")[0].trim();
        referenceTable.set(courseCode,courseName);
        //code block that set shortcut to the faculty profile
        const facultyRawName=column[8].textContent.replaceAll("\t","");
        column[8].addEventListener("click",()=>{
            const facultyProfileURL=generateFacultyProfileURL(facultyRawName);
            window.open(facultyProfileURL,"_blank");
        })
    });
    return referenceTable;
}
//entire function to restructure the timetables page

const restructureTimeTable=()=>
{
    const table=document.getElementById("timeTableStyle");
    table.classList.add("refurbished");
    
    const referenceTable=mapCourseNameToCode();
    const listOfClasses=table.querySelectorAll("[bgcolor='#CCFF33']");
    const stylePP=`
        .classItem .expandedDetail { display: none; }
        .classItem.expanded .expandedDetail { display: block; }
        .classItem.expanded .conciseDetail { display: none; }`;
    const styleEle=document.createElement("style");
    styleEle.innerHTML=stylePP;
    document.head.appendChild(styleEle);
    for(let classes of listOfClasses){
        // console.log(classes.textContent);
        const classDetails=classes.textContent.split("-");
        let slot=classDetails[0];
        let classID=classDetails[1];
        let type=(classDetails[2]=="LO")?"Lab":"Theory";
        let building=classDetails[3];
        let room=classDetails[4];
        const classNameText = referenceTable.get(classID);
        const conciseDetail=`<div style="padding:6px;">
            <div style="font-size:14px; font-weight:bold;">${classNameText}</div>
            <div style="margin-top:4px;">
                <span><strong>Venue:</strong> ${building}-${room}</span><br>
            </div>
            </div>`
        const expandedDetail= `<div style="padding:6px;">
            <div style="font-size:14px; font-weight:bold;">${classID}</div>
            <div style="margin-top:4px;">
                <span><strong>Slot:</strong> ${slot}</span><br>
                <span><strong>Venue:</strong> ${building}-${room}</span><br>
                <span><strong>Type:</strong> ${type}</span>
            </div>
            </div>`;
        const fullDetail=`
            <div class="classItem theoryClass">
                <div class="conciseDetail">
                    ${conciseDetail}
                </div>

                <div class="expandedDetail">
                    ${expandedDetail}
                </div>
            </div>
        `;
        classes.innerHTML=fullDetail;
        classes.classList.add((type=="Theory")?"theoryClass":"LABClass");
        classes.setAttribute("bgcolor",(classes.classList.contains("theoryClass"))?"#CCFF33":"#a8c944ff");
        classes.addEventListener("mouseenter",(e)=>
            {
                e.currentTarget.querySelector(".classItem").classList.add("expanded");
                classes.setAttribute("bgcolor","#579befff");
            });
        classes.addEventListener("mouseleave",(e)=>
            {
                e.currentTarget.querySelector(".classItem").classList.remove("expanded");
                classes.setAttribute("bgcolor",(e.target.classList.contains("theoryClass"))?"#CCFF33":"#a8c944ff");
            });
    };

};

//function to process faculty field detail to generate url to vtop
const generateFacultyProfileURL=(namefield)=>
{
    const name=namefield.split("-")[0].trim();
    const nameParts=name.split(" ");
    while(nameParts[0].length==1)
    {
        const initial=nameParts.shift();
        nameParts.push(initial);
    }
    //pulls up the faculty profile directly but only works for faculty with a doctrate
    const formatedname=nameParts.join("-").toLowerCase();
    const output="https://chennai.vit.ac.in/member/dr-"+formatedname;

    //pulls up search result for the faculty name
    // const formatedname=nameParts.join(" ").toLowerCase();
    // const output="https://chennai.vit.ac.in/?s="+formatedname;



    return output;
};
const observer=new MutationObserver(pageContextFinder);
observer.observe(document,{childList:true,subtree:true});


const processSelectLatestSem=()=>
{
    const topHeader=document.querySelector(".card-header.primaryBorderTop");
    if(topHeader.classList.contains("alreadyVisited"))return;
    topHeader.classList.add("alreadyVisited");
    const semSelectionDropDown=document.getElementById("semesterSubId");
    semSelectionDropDown.value=semSelectionDropDown.children[1].value;
    processViewTimeTable();
}
