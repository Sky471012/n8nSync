async function checkexistingAuth() {
    try{
        const response = await fetch(window.N8NSYNC_CONFIG.apiUrl('/auth/validate'),{
            method:"GET",
            credentials:"include" //include cookies
        })
        if(response.ok){
            const data = await response.json();
            if(data.valid){
                window.location.href = window.N8NSYNC_CONFIG.frontendUrl('/chat.html')
                return;
            }
        }
    }
    catch (error){
        console.error('Auth validation error: ',error);
    }
}
document.addEventListener('DOMContentLoaded',async()=>{
    await checkexistingAuth();
})

