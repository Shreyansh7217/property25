import * as React from "react";
import {render,screen,fireEvent,waitFor} from "@testing-library/react";
import {describe,it,expect,vi,beforeEach} from "vitest";
import {AuthFlowForm} from "@/components/auth/auth-flow-form";
vi.mock("next/navigation",()=>({useRouter:()=>({push:vi.fn()})}));
const google = vi.hoisted(()=>({popup:vi.fn()}));
vi.mock("@/lib/auth/firebase-client",()=>({isFirebaseGoogleConfigured:()=>true,signInWithFirebaseGooglePopup:google.popup}));
describe("Viewer and Lister authentication choices",()=>{
 beforeEach(()=>vi.restoreAllMocks());
 it("puts two audience buttons above credentials and requires an explicit choice",()=>{
  render(<AuthFlowForm mode="login" title="Welcome back" summary="Sign in"/>);
  const viewer=screen.getByRole("button",{name:/Property Viewer Browse properties/});
  const lister=screen.getByRole("button",{name:/Property Lister Post properties/});
  expect(viewer).toHaveAttribute("aria-pressed","false");expect(lister).toHaveAttribute("aria-pressed","false");
  expect(viewer.compareDocumentPosition(screen.getByLabelText(/Email address/)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  fireEvent.click(lister);expect(lister).toHaveAttribute("aria-pressed","true");
  expect(screen.getByText(/existing Broker or Self Owner account/)).toBeVisible();
  expect(screen.getByRole("link",{name:"Create an account"})).toHaveAttribute("href",expect.stringContaining("intent=lister"));
 });
 it("requires a phone number for Viewer login before starting Google",async()=>{
  render(<AuthFlowForm mode="login" title="Welcome" summary="Sign in"/>);
  fireEvent.click(screen.getByRole("button",{name:/Property Viewer Browse properties/}));
  expect(screen.getByLabelText(/Mobile number/)).toBeRequired();
  fireEvent.click(screen.getByRole("button",{name:"Continue with Google"}));
  await waitFor(()=>expect(screen.getByRole("alert")).toHaveTextContent("Add your mobile number"));
  expect(google.popup).not.toHaveBeenCalled();
 });
 it("shows lister types only under Lister and removes business fields when switching to Viewer",()=>{
  render(<AuthFlowForm mode="register" title="Register" summary="Create account"/>);
  expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button",{name:/Property Lister Post properties/}));
  fireEvent.click(screen.getByRole("radio",{name:/Broker/}));
  expect(screen.getByLabelText(/city where you work|Operating city|Broker city|Work city/i)).toBeRequired();
  fireEvent.click(screen.getByRole("button",{name:/Property Viewer Browse properties/}));
  expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
  expect(document.querySelector('input[name="brokerCity"]')).toBeNull();
  expect(screen.getByRole("link",{name:"Sign in"})).toHaveAttribute("href",expect.stringContaining("intent=viewer"));
 });
 it("submits an explicit Viewer account without listing roles",async()=>{
  const fetchMock=vi.fn<typeof fetch>(async()=>new Response(JSON.stringify({success:true,deliveryStatus:"sent"}),{status:201}));vi.stubGlobal("fetch",fetchMock);
  render(<AuthFlowForm mode="register" initialIntent="VIEWER" title="Register" summary="Create account"/>);
  const form=document.querySelector('form')!;
  for(const [name,value]of Object.entries({fullName:"Viewer Test",email:"viewer@example.test",phone:"9876543210",password:"test-password-long",confirmPassword:"test-password-long"})){fireEvent.change(form.querySelector(`[name="${name}"]`)!,{target:{value}});}
  fireEvent.click(screen.getByRole("checkbox",{name:/Terms of Use/}));
  fireEvent.submit(form);
  await waitFor(()=>expect(fetchMock).toHaveBeenCalled());
  expect(JSON.parse(String(fetchMock.mock.calls[0]![1]?.body))).toMatchObject({accountType:"BUYER",accountIntent:"VIEWER",redirectTo:"/properties"});
 });
});
