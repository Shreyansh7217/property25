import {chromium,expect} from '@playwright/test';
import {randomBytes} from 'node:crypto';
import mongoose from 'mongoose';
import {prisma} from '../../src/lib/db/client';
import {hashOpaqueToken} from '../../src/lib/auth/crypto';
import {getActiveCategories} from '../../src/modules/taxonomy/service';
async function main(){
 const broker=await prisma.roleAssignment.findFirstOrThrow({where:{role:'BROKER',status:'ACTIVE'},select:{userId:true}});
 const token=randomBytes(32).toString('base64url');
 const session=await prisma.authenticationSession.create({data:{userId:broker.userId,tokenHash:hashOpaqueToken(token),activeRole:'BROKER',expiresAt:new Date(Date.now()+600000),lastSeenAt:new Date()}});
 let browser:Awaited<ReturnType<typeof chromium.launch>>|undefined;
 try{const data=await getActiveCategories({includeTypes:true});expect(data.items.length).toBeGreaterThan(1);
 browser=await chromium.launch();const context=await browser.newContext({viewport:{width:1440,height:1000}});await context.addCookies([{name:process.env.SESSION_COOKIE_NAME||'bhumisetu_session',value:token,url:'http://localhost:3000',httpOnly:true,sameSite:'Lax'}]);const page=await context.newPage();await page.goto('http://localhost:3000/dashboard/broker/properties/new',{waitUntil:'networkidle',timeout:90000});
 await page.getByRole('button',{name:/Submit/}).first().click();await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toContainText('category and subtype');
 const commercial=data.items.find(c=>c.code==='COMMERCIAL')!;const residential=data.items.find(c=>c.code==='RESIDENTIAL')!;
 await page.getByRole('button',{name:commercial.name,exact:true}).click();const subtype=commercial.propertyTypes!.find(t=>t.allowedPurposes.some(p=>p.code==='BUY'))!;await page.getByRole('button',{name:subtype.name,exact:true}).click();await expect(page.getByRole('button',{name:subtype.name,exact:true})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:residential.name,exact:true}).click();await page.getByRole('button',{name:'Next Step',exact:true}).click();await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toContainText('category and subtype');
 const home=residential.propertyTypes!.find(t=>t.allowedPurposes.some(p=>p.code==='BUY'))!;await page.getByRole('button',{name:home.name,exact:true}).click();await page.getByRole('button',{name:'Next Step',exact:true}).click();await page.getByRole('button',{name:/Submit/}).first().click();await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toContainText('city/town');
 const states=await (await context.request.get('http://localhost:3000/api/locations/states')).json();expect(states.items.length).toBe(36);
 const up=states.items.find((s:{code:string})=>s.code==='UP');const ka=states.items.find((s:{code:string})=>s.code==='KA');
 await expect(page.locator('#posting-state-select option')).toHaveCount(37);
 await page.locator('#posting-state-select').selectOption(up.id);
 await expect.poll(()=>page.locator('#posting-district-select option').count()).toBeGreaterThan(1);
 const districts=await (await context.request.get(`http://localhost:3000/api/locations/districts?stateId=${up.id}&limit=100`)).json();const district=districts.items.find((d:{cityCount:number})=>d.cityCount>0);expect(district).toBeTruthy();
 const [citiesResponse]=await Promise.all([page.waitForResponse(r=>r.url().includes('/api/locations/cities?')&&r.url().includes(`districtId=${district.id}`)),page.locator('#posting-district-select').selectOption(district.id)]);
 const scopedCities=(await citiesResponse.json()).items;expect(scopedCities.length).toBeGreaterThan(0);expect(scopedCities.every((c:{stateId:string;districtId:string})=>c.stateId===up.id&&c.districtId===district.id)).toBe(true);
 await page.locator('#posting-city-select').click();await page.getByRole('option').first().click();
 await expect(page.locator('#posting-city-select')).not.toContainText('Choose Indian city');
 await page.locator('#posting-state-select').selectOption(ka.id);
 await expect(page.locator('#posting-city-select')).toContainText('Choose Indian city');await expect(page.locator('#posting-district-select')).toHaveValue('');
 console.log('PASS: 36 states/UTs, dependent districts and scoped cities, and city/district reset when changing state.');
 console.log('PASS: live category/subtype choices, reset after category change, blocked empty category/subtype and skipped location steps.');
 }finally{await browser?.close();await prisma.authenticationSession.delete({where:{id:session.id}});await mongoose.disconnect();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
