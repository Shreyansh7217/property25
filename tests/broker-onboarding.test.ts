import {describe,it,expect,vi} from "vitest";
vi.mock("@/lib/db/client",()=>({prisma:{$transaction:vi.fn()}}));
import {applyForBrokerAccess,brokerApplicationSchema} from "@/modules/auth/broker-onboarding";
import {prisma} from "@/lib/db/client";
describe("broker access application",()=>{
 it("requires authentication before any write",async()=>{await expect(applyForBrokerAccess({isAuthenticated:false,userId:null,roles:["GUEST"],organizations:[],activeRole:null},{})).rejects.toThrow("Sign in");expect(prisma.$transaction).not.toHaveBeenCalled();});
 it("validates business details and blocks client approval fields",()=>{const input={agencyName:"Test Agency",city:"Delhi",businessPhone:"9876543210",reraRegistrationNo:""};expect(brokerApplicationSchema.parse(input).businessPhone).toBe("+919876543210");expect(brokerApplicationSchema.safeParse({...input,status:"VERIFIED",roles:["BROKER"]}).success).toBe(false);expect(brokerApplicationSchema.safeParse({...input,businessPhone:"invalid"}).success).toBe(false);});
});
