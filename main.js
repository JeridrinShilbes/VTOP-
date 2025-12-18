localStorage.setItem("found","false");
const restructureTimeTable=()=>
{
    console.log("button pressed");
    const table=document.getElementById("timeTableStyle");
    const foundState=localStorage.getItem("found");
    if(table!=null)
    {
        if(foundState=="false")
        {
            localStorage.setItem("found","true");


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
                const img=document.createElement("img");
                img.src="https://chennai.vit.ac.in/wp-content/uploads/2020/09/50567_AnjaliSCE-Anjali-Gopakumar.jpeg";
                column[8].appendChild(img);
            });

            const listOfClasses=table.querySelectorAll("[bgcolor='#CCFF33']");
            for(let classes of listOfClasses){
                // console.log(classes.textContent);
                const classDetails=classes.textContent.split("-");
                let slot=classDetails[0];
                let classID=classDetails[1];
                let type=(classDetails[2]=="TH")?"Theory":"Lab";
                let building=classDetails[3];
                let room=classDetails[4];

                const classNameText = referenceTable.get(classID);
                classes.textContent=classNameText;
                const expandedDetail= `<div style="padding:6px;">
                    <div style="font-size:14px; font-weight:bold;">${classID}</div>
                    <div style="margin-top:4px;">
                        <span><strong>Slot:</strong> ${slot}</span><br>
                        <span><strong>Venue:</strong> ${building}-${room}</span><br>
                        <span><strong>Type:</strong> ${type}</span>
                    </div>
                    </div>`;
                classes.addEventListener("mouseenter",(e)=>
                    {
                        e.target.innerHTML=expandedDetail;
                        e.target.setAttribute("bgcolor","#579befff");
                    });
                classes.addEventListener("mouseleave",(e)=>
                    {
                        e.target.innerHTML=classNameText;
                        e.target.setAttribute("bgcolor","#CCFF33");
                    });
            };

        }
        else return;
    }
    else localStorage.setItem("found","false");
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
const observer=new MutationObserver(restructureTimeTable);
observer.observe(document,{childList:true,subtree:true});
