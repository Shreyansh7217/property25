/** Fill blank Broker/Owner forms using a disposable database and the local taxonomy/location configuration. */
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { chromium, expect } from '@playwright/test';
import mongoose from 'mongoose';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
async function main() {
    const source = await mongoose.createConnection(process.env.MONGODB_URI!, { dbName: process.env.MONGODB_DB_NAME }).asPromise();
    const taxonomy = await import('../../src/models/Category');
    const locations = await import('../../src/models/Location');
    const configuration = [];
    for (const [name, model] of Object.entries({ ...taxonomy, ...locations })) {
        if (['LocationModel', 'LocationImportRunModel'].includes(name))
            continue;
        const collection = model.collection.collectionName;
        const rows = await source.db!.collection(collection).find({}).toArray();
        if (rows.length)
            configuration.push({ collection, rows });
    }
    await source.close();
    const replica = await MongoMemoryReplSet.create({ replSet: { count: 1 }, binary: { version: '8.0.16' } });
    const origin = 'http://127.0.0.1:3018';
    Object.assign(process.env, { MONGODB_URI: replica.getUri(), MONGODB_DB_NAME: 'property25_blank_forms', AUTH_SECRET: 'isolated-form-test-secret-at-least-32-characters', PUBLIC_LAUNCH_MODE: 'false', NEXT_PUBLIC_PUBLIC_LAUNCH_MODE: 'false', NEXT_PUBLIC_APP_URL: origin, SESSION_COOKIE_NAME: 'property25_blank_forms', RAZORPAY_KEY_ID: '', RAZORPAY_KEY_SECRET: '', RAZORPAY_WEBHOOK_SECRET: '', NEXT_DIST_DIR: '.next-blank-forms', MEDIA_PROVIDER: 'LOCAL_DEV' });
    const { prisma } = await import('../../src/lib/db/client');
    const { connectToMongoDB } = await import('../../src/lib/db/mongodb');
    await connectToMongoDB();
    for (const { collection, rows } of configuration)
        await mongoose.connection.db!.collection(collection).insertMany(rows);
    const { hashOpaqueToken } = await import('../../src/lib/auth/crypto');
    const accounts = [];
    for (const [index, scenario] of ([{ role: 'BROKER', purpose: 'BUY', category: 'Residential', subtype: 'Apartment' }, { role: 'OWNER', purpose: 'BUY', category: 'Residential', subtype: 'Apartment' }, { role: 'BROKER', purpose: 'RENT', category: 'Residential', subtype: 'Apartment' }, { role: 'OWNER', purpose: 'BUY', category: 'Residential', subtype: 'Residential Plot' }, { role: 'BROKER', purpose: 'LEASE', category: 'Commercial', subtype: 'Office' }] as const).entries()) {
        const { role } = scenario;
        const user = await prisma.user.create({ data: { fullName: `${role} Form QA`, email: `${role.toLowerCase()}-form-${index}@example.test`, roles: [role], status: 'ACTIVE', emailVerifiedAt: new Date() } });
        await prisma.roleAssignment.create({ data: { userId: user.id, role, status: 'ACTIVE' } });
        await prisma.userProfile.create({ data: { userId: user.id, accountType: role } });
        if (role === 'BROKER')
            await prisma.brokerProfile.create({ data: { userId: user.id, displayName: user.fullName, operatingAreas: [] } });
        else
            await prisma.ownerProfile.create({ data: { userId: user.id } });
        const token = randomBytes(32).toString('base64url');
        await prisma.authenticationSession.create({ data: { userId: user.id, tokenHash: hashOpaqueToken(token), activeRole: role, expiresAt: new Date(Date.now() + 3600000), lastSeenAt: new Date() } });
        accounts.push({ role, user, token, scenario, index });
    }
    let output = '';
    const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '-H', '127.0.0.1', '-p', '3018'], { env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
    server.stdout.on('data', c => output = (output + c).slice(-12000));
    server.stderr.on('data', c => output = (output + c).slice(-12000));
    const browser = await chromium.launch();
    const results = [];
    const files: string[] = [];
    const evidence = 'audit-reports/property25-listing-payments';
    await mkdir(evidence, { recursive: true });
    try {
        for (let i = 0; i < 100; i++) {
            try {
                if ((await fetch(origin + '/api/health')).ok)
                    break;
            }
            catch { }
            await new Promise(r => setTimeout(r, 1000));
        }
        for (const { role, user, token, scenario, index } of accounts) {
            const workspace = role.toLowerCase();
            const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
            await context.addCookies([{ name: 'property25_blank_forms', value: token, url: origin, httpOnly: true, sameSite: 'Lax' }]);
            const page = await context.newPage();
            const pageErrors: string[] = [];
            page.on('pageerror', e => pageErrors.push(e.message));
            await page.goto(`${origin}/dashboard/${workspace}/properties/new`, { waitUntil: 'networkidle', timeout: 90000 });
            const alerts = page.locator('[role="alert"]:not(#__next-route-announcer__)');
            async function next(step: number) { await page.getByRole('button', { name: 'Next Step', exact: true }).click(); await expect(page.getByText(`Step ${step + 1} of 9`, { exact: true })).toBeVisible(); if (await alerts.count())
                throw new Error(`${role} step ${step}: ${await alerts.allTextContents()}`); }
            await page.getByRole('button', { name: scenario.purpose === 'BUY' ? /Sell Property/ : scenario.purpose === 'RENT' ? /Rent \/ PG Accommodation/ : /Commercial \/ Land Lease/ }).click();
            await next(1);
            await page.getByRole('button', { name: /Submit/ }).first().click();
            await expect(alerts).toContainText('category and subtype');
            await page.getByRole('button', { name: scenario.category, exact: true }).click();
            // Match the visible canonical apartment subtype, avoiding seeded drafts.
            await page.getByRole('button', { name: new RegExp('^' + scenario.subtype) }).click();
            await next(2);
            await (async () => { const states = await (await context.request.get(origin + '/api/locations/states')).json(); await page.locator('#posting-state-select').selectOption(states.items.find((s: {
                code: string;
            }) => s.code === 'UP').id); })();
            await expect.poll(() => page.locator('#posting-district-select option').count()).toBeGreaterThan(1);
            await expect.poll(() => page.locator('#posting-city-select').textContent()).toBeTruthy();
            await page.locator('#posting-city-select').click();
            await expect(page.getByRole('listbox').getByRole('option').first()).toBeVisible();
            await page.getByRole('listbox').getByRole('option').first().click();
            await page.locator('#custom-locality-name').fill('QA Test Area');
            await page.locator('textarea[placeholder^="Unit/House"]').fill('QA test only, unit 101, Example Street');
            await page.locator('#location-pincode').fill('226001');
            await next(3);
            for (const [id, value] of Object.entries({ 'spec-bedrooms': '2', 'spec-bathrooms': '2', 'spec-carpet-area': '900', 'spec-builtup-area': '1100', 'spec-sba-area': '1200', 'spec-plot-area': '1200', 'spec-floor': '2', 'spec-total-floors': '5' })) {
                const input = page.locator('#' + id);
                if (await input.count())
                    await input.fill(value);
            }
            // Fill any additional required schema-driven numeric fields.
            for (const input of await page.locator('input[type="number"]').all())
                if (!(await input.inputValue()))
                    await input.fill('2');
            for (const select of await page.getByRole('combobox').all()) {
                await select.click();
                const options = page.getByRole('listbox').getByRole('option');
                if (await options.count() > 1)
                    await options.nth(1).click();
                else
                    await page.keyboard.press('Escape');
            }
            await next(4);
            await page.locator('#posting-price').fill('0');
            await page.getByRole('button',{name:'Next Step',exact:true}).click();
            await expect(alerts).toContainText(/price|rent|greater|positive/i);
            await page.locator('#posting-price').fill(scenario.purpose === 'BUY' ? '5500000' : '25000');
            if (scenario.purpose !== 'BUY')
                await page.locator('#posting-deposit').fill('50000');
            await next(5);
            await next(6);
            const [upload] = await Promise.all([page.waitForResponse(r => r.url().includes('/api/media/upload') && r.request().method() === 'POST'), page.locator('input[type="file"]').first().setInputFiles('public/images/categories/residential-apartments.jpg')]);
            if (!upload.ok())
                throw new Error(await upload.text());
            const uploaded = (await upload.json()).asset;
            const asset = await prisma.cmsAsset.findUniqueOrThrow({ where: { id: uploaded.assetId } });
            files.push(`storage/private-media/${asset.storageKey}`);
            await expect(page.getByText(/Uploading/)).toHaveCount(0);
            await next(7);
            await page.locator('#posting-title').fill(`${role} QA Test Property - Not For Sale`);
            await page.locator('#posting-description').fill('This is an isolated automated form test property. It verifies complete listing data entry and submission and is not offered for sale.');
            await next(8);
            const [save] = await Promise.all([page.waitForResponse(r => r.url().endsWith('/api/account/properties') && r.request().method() === 'POST'), page.getByRole('button', { name: 'Save Draft', exact: true }).first().click()]);
            if (!save.ok())
                throw new Error(`${role} save: ${await save.text()}`);
            const saved = await save.json();
            await expect(page.getByTestId('wizard-saved-draft-banner')).toBeVisible();
            const requestHeaders = {Origin:origin};
            const ids=[saved.id];
            const originalPayload=save.request().postDataJSON();
            if(role === 'BROKER') {
                const small=await context.request.post(origin+'/api/listing-batches',{headers:requestHeaders,data:{propertyIds:ids}});
                const smallBatch=await small.json();
                const blocked=await context.request.post(origin+'/api/payments/create-order',{headers:requestHeaders,data:{batchId:smallBatch._id}});
                expect(blocked.status()).toBe(400);expect((await blocked.json()).message).toContain('at least 5');
                await page.goto(`${origin}/dashboard/broker/listing-checkout?batch=${smallBatch._id}`,{waitUntil:'networkidle'});
                await expect(page.getByRole('button',{name:/^Pay/})).toBeDisabled();
                for(let n=1;n<(index===0?6:5);n++) {
                    const clone=await context.request.post(origin+'/api/account/properties',{headers:requestHeaders,data:{...originalPayload,title:`QA Batch Property ${index}-${n} - Not For Sale`}});
                    if(!clone.ok())throw new Error(await clone.text());ids.push((await clone.json()).id);
                }
            }
            const batchResponse=await context.request.post(origin+'/api/listing-batches',{headers:requestHeaders,data:{propertyIds:ids}});
            if(!batchResponse.ok())throw new Error(await batchResponse.text());
            const batch=await batchResponse.json();
            await page.goto(`${origin}/dashboard/${workspace}/listing-checkout?batch=${batch._id}`,{waitUntil:'networkidle'});
            const amount=role==='BROKER'?ids.length*25:99;
            await expect(page.getByRole('button',{name:`Pay ₹${amount}.00 & Submit Listings`,exact:true})).toBeEnabled();
            const { ListingOrder, ListingItem, OwnerEntitlement, ListingPeriod } = await import('../../src/modules/listing-payments/models');
            const { grantListingPeriods } = await import('../../src/modules/listing-payments/periods');
            const { withMongoTransaction } = await import('../../src/lib/db/mongoose-adapter');
            const order=await ListingOrder.create({brokerId:user.id,batchId:batch._id,keyId:'isolated-test',accountType:role,propertyIds:ids,unitAmountPaise:role==='BROKER'?2500:9900,subtotalPaise:amount*100,taxPaise:0,totalPaise:amount*100,taxLabel:'Test fixture',status:'CAPTURED'});
            for(const propertyId of ids)await ListingItem.create({brokerId:user.id,orderId:order._id,propertyId,feePaise:role==='BROKER'?2500:9900,status:'PAID'});
            if(role==='OWNER')await OwnerEntitlement.create({_id:user.id,orderId:order._id,paymentId:`isolated-owner-payment-${index}`,amountPaise:9900,status:'AVAILABLE'});
            await withMongoTransaction(()=>grantListingPeriods(order));
            await page.goto(`${origin}/dashboard/${workspace}/properties/${saved.id}/edit`, { waitUntil: 'networkidle' });
            for (let i = 1; i <= 8; i++) await next(i);
            const [submit] = await Promise.all([page.waitForResponse(r => r.url().endsWith(`/api/account/properties/${saved.id}`) && r.request().method() === 'PATCH' && (r.request().postData() ?? '').includes('"mode":"SUBMIT"'), { timeout: 45000 }), page.getByRole('button', { name: role === 'OWNER' ? 'Save & continue' : 'Save & add to listing batch', exact: true }).click()]);
            if (!submit.ok())
                throw new Error(`${role} submit: ${await submit.text()}`);
            expect((await submit.json()).status).toBe('PENDING_MODERATION');
            const persisted = await prisma.property.findUniqueOrThrow({ where: { id: saved.id } });
            expect(persisted.price).toBe(scenario.purpose === 'BUY' ? 5500000 : 25000);
            if (scenario.subtype === 'Apartment')
                expect(persisted.bedrooms).toBe(2);
            expect(persisted.listingPurposeCode).toBe(scenario.purpose);
            expect(persisted.status).toBe('PENDING_MODERATION');
            expect(pageErrors).toEqual([]);
            await page.screenshot({ path: `${evidence}/${workspace}-${index}-blank-form-submitted.png`, fullPage: true });
            const {transitionAdminPropertyStatus}=await import('../../src/modules/properties/admin-service');
            await transitionAdminPropertyStatus({isAuthenticated:true,userId:'isolated-admin',roles:['SUPER_ADMIN'],activeRole:'SUPER_ADMIN',organizations:[]},saved.id,{nextStatus:'ACTIVE'});
            const live=await prisma.property.findUniqueOrThrow({where:{id:saved.id}});
            expect(live.expiresAt).not.toBeNull();
            expect(live.expiresAt!.getTime()-live.publishedAt!.getTime()).toBeLessThanOrEqual(30*86400000+1000);
            expect(live.expiresAt!.getTime()-live.publishedAt!.getTime()).toBeGreaterThanOrEqual(30*86400000-1000);
            // Expired public listings remain editable and can be renewed individually.
            await prisma.property.update({where:{id:saved.id},data:{expiresAt:new Date(0)}});
            await ListingPeriod.updateOne({propertyId:saved.id},{$set:{expiresAt:new Date(0)}});
            await page.goto(`${origin}/dashboard/${workspace}/listing-checkout?renew=${saved.id}`,{waitUntil:'networkidle'});
            await page.getByRole('button',{name:'Save batch & review price'}).click();
            await expect(page.getByRole('button',{name:`Pay ₹${role==='OWNER'?149:49}.00 & Submit Listings`,exact:true})).toBeEnabled();
            await page.screenshot({path:`${evidence}/${workspace}-${index}-renewal-checkout.png`,fullPage:true});
            results.push({ role, purpose: scenario.purpose, subtype: scenario.subtype, propertyId: saved.id, status: persisted.status, checks: ['blank form data entry', 'state and city selection', 'custom locality', 'specifications', 'pricing', 'photo upload', 'save and reopen', 'paid fixture submission', 'database readback',...(role === 'BROKER' ? ['minimum five initial broker listings (six accepted)'] : ['new owner ₹99 checkout']),'30-day publication deadline','individual renewal checkout at ₹49/₹149'] });
            console.log('PASS', role, JSON.stringify(results.at(-1)));
            await context.close();
        }
        await unlink(`${evidence}/blank-form-failure.txt`).catch(() => {});
        await unlink(`${evidence}/blank-form-failure.png`).catch(() => {});
    }
    catch (e) {
        for (const ctx of browser.contexts())
            for (const p of ctx.pages())
                await p.screenshot({ path: `${evidence}/blank-form-failure.png`, fullPage: true }).catch(() => { });
        console.error(output);
        await writeFile(`${evidence}/blank-form-failure.txt`, String(e));
        throw e;
    }
    finally {
        await writeFile(`${evidence}/blank-form-verification.json`, JSON.stringify({ isolated: true, realCharges: false, results }, null, 2));
        await browser.close();
        server.kill('SIGTERM');
        await mongoose.disconnect();
        await replica.stop();
        for (const file of files)
            await unlink(file).catch(() => { });
    }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
