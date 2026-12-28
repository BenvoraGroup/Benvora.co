const form=document.querySelector('form')
const feedback=form.querySelector('[role=status]')
const submit=form.querySelector('button')
const service=new URLSearchParams(location.search).get('service')
// Only preselect services offered by this form.
if(service && form.elements.project_type) form.elements.project_type.value=service
if(location.protocol==='file:'){
  submit.disabled=true
  feedback.textContent='This offline preview cannot send. Open the site with launch.cmd or email hello@benvora.com.'
}
form.addEventListener('submit',async event=>{
  event.preventDefault()
  if(submit.disabled)return
  submit.disabled=true
  feedback.textContent='Sending...'
  try{
    const response=await fetch('/api/intake',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(Object.fromEntries(new FormData(form))),signal:AbortSignal.timeout(15000)})
    const result=await response.json()
    if(response.status===201&&result.success){
      form.reset()
      document.dispatchEvent(new Event('benvora:enquiry-success'))
    }
    feedback.textContent=result.message
  }catch{
    feedback.textContent='We could not confirm delivery. Please try again or email hello@benvora.com.'
  }finally{submit.disabled=false}
})
