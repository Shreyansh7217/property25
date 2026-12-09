import {chromium,expect} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {loginSchema,publicListingRegistrationSchema} from '../src/validations/auth';
async function main(){
 const browser=await chromium.launch();const context=await browser.newContext({viewport:{width:390,height:844}});const page=await context.newPage();
 const results:string[]=[];const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const directory='audit-reports/property25-auth-audience';await mkdir(directory,{recursive:true});
 try{
  await page.goto('http://localhost:3000/login',{waitUntil:'networkidle',timeout:90000});
  const viewer=page.getByRole('button',{name:/Property Viewer Browse properties/});const lister=page.getByRole('button',{name:/Property Lister Post properties/});
  await expect(viewer).toBeVisible();await expect(lister).toBeVisible();const v=await viewer.boundingBox();const l=await lister.boundingBox();expect(v?.y).toBe(l?.y);
  await viewer.click();await expect(page.locator('[name="phone"]')).toHaveAttribute('required','');
  await page.getByRole('button',{name:'Continue with Google',exact:true}).click();await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toContainText('Add your mobile number');
  let loginPayload:unknown;
  await page.route('**/api/auth/login',async route=>{loginPayload=loginSchema.parse(route.request().postDataJSON());await route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({message:'QA login captured'})});});
  await page.locator('[name="phone"]').fill('9876543210');await page.locator('[name="email"]').fill('viewer@example.test');await page.locator('[name="password"]').fill('auth-browser-password-123');await page.getByRole('button',{name:'Sign in securely'}).click();await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toHaveText('QA login captured');
  expect(loginPayload).toMatchObject({accountIntent:'VIEWER',phone:'9876543210',redirectTo:'/properties'});
  await expect(page.getByRole('link',{name:'Create an account'})).toHaveAttribute('href',/intent=viewer/);
  await page.screenshot({path:`${directory}/login-viewer-mobile.png`,fullPage:true});
  await lister.click();await expect(lister).toHaveAttribute('aria-pressed','true');await expect(page.getByRole('link',{name:'Create an account'})).toHaveAttribute('href',/intent=lister/);
  results.push('Viewer login requires a phone before Google, sends phone in password login, targets /properties and preserves Viewer/Lister context');
  await page.getByRole('link',{name:'Create an account'}).click();await expect(page.getByRole('radio')).toHaveCount(2);
  const payloads:unknown[]=[];
  await page.route('**/api/auth/register',async route=>{const body=route.request().postDataJSON();const parsed=publicListingRegistrationSchema.safeParse(body);payloads.push(body);if(!parsed.success)throw new Error(JSON.stringify(parsed.error.issues));await route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({success:true,deliveryStatus:'sent'})});});
  for(const kind of ['VIEWER','BROKER','OWNER'] as const){
   await page.getByRole('button',{name:kind==='VIEWER'?/Property Viewer Browse properties/:/Property Lister Post properties/}).click();
   if(kind!=='VIEWER')await page.getByRole('radio',{name:kind==='BROKER'?/^Broker/:/^Self Owner/}).click();
   await page.locator('[name="fullName"]').fill('Auth Browser QA');await page.locator('[name="email"]').fill(`${kind.toLowerCase()}@example.test`);await page.locator('[name="phone"]').fill('9876543210');await page.locator('[name="password"]').fill('auth-browser-password-123');await page.locator('[name="confirmPassword"]').fill('auth-browser-password-123');
   if(kind==='BROKER')await page.locator('[name="brokerCity"]').fill('Delhi');
   await page.locator('[name="termsAccepted"]').check();
   if(kind==='VIEWER'){await expect(page.getByRole('radio')).toHaveCount(0);await expect(page.locator('[name="brokerCity"]')).toHaveCount(0);}
   await page.screenshot({path:`${directory}/register-${kind.toLowerCase()}-mobile.png`,fullPage:true});
   await page.getByRole('button',{name:'Create account',exact:true}).click();await expect(page.getByRole('status')).toContainText('created');
   expect(payloads.at(-1)).toMatchObject({accountType:kind==='VIEWER'?'BUYER':kind,accountIntent:kind==='VIEWER'?'VIEWER':'LISTER'});
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   results.push(`${kind} registration sends an explicit, valid server payload; no horizontal overflow at 390px`);
  }
  expect(errors).toEqual([]);console.log('PASS',results);await writeFile(`${directory}/verification.json`,JSON.stringify({results,browserErrors:errors,registrationRequests:'Intercepted and validated with the real schema; no accounts or email sent'},null,2));
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
