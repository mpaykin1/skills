// Original META compute adapter. Native Vulkan setup follows existing META Lavapipe probe
// pinned 2b30e4b58b6529f1fc668adc87f58ef8dd68e838 / probe blob6515ded5,
// VVL instrumentation blob0c5de366. C is native Vulkan host, NOT Rust.
#include <vulkan/vulkan.h>
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <time.h>
#define VK(x) do {VkResult r=(x);if(r!=VK_SUCCESS){fprintf(stderr,"%s: %d\n",#x,r);exit(1);}}while(0)
#define CHECK(x) do {if(!(x)){fprintf(stderr,"failed: %s\n",#x);exit(1);}}while(0)
#define CAP 1048576u
static int errors=0, expected=0,negative=0;
static VKAPI_ATTR VkBool32 VKAPI_CALL debug_cb(VkDebugUtilsMessageSeverityFlagBitsEXT sev,VkDebugUtilsMessageTypeFlagsEXT type,const VkDebugUtilsMessengerCallbackDataEXT* data,void* user){
 (void)type;(void)user;if(sev&VK_DEBUG_UTILS_MESSAGE_SEVERITY_ERROR_BIT_EXT){errors++;const char* id=data->pMessageIdName?data->pMessageIdName:"unknown";fprintf(stderr,"VVL_ERROR|%s|%s\n",id,data->pMessage?data->pMessage:"");if(negative&&!strcmp(id,"VUID-VkBufferCreateInfo-size-00912")){expected++;return VK_TRUE;}}return VK_FALSE;
}
static uint32_t memtype(VkPhysicalDevice p,uint32_t bits,VkMemoryPropertyFlags flags){
 VkPhysicalDeviceMemoryProperties m;vkGetPhysicalDeviceMemoryProperties(p,&m);for(uint32_t i=0;i<m.memoryTypeCount;i++)if((bits&(1u<<i))&&(m.memoryTypes[i].propertyFlags&flags)==flags)return i;fprintf(stderr,"missing memory type\n");exit(1);
}
typedef struct{VkBuffer b;VkDeviceMemory m;VkDeviceSize size;} Buf;
static Buf buffer(VkDevice d,VkPhysicalDevice p,VkDeviceSize size){
 Buf a={.size=size};VkBufferCreateInfo bi={.sType=VK_STRUCTURE_TYPE_BUFFER_CREATE_INFO,.size=size,.usage=VK_BUFFER_USAGE_STORAGE_BUFFER_BIT,.sharingMode=VK_SHARING_MODE_EXCLUSIVE};VK(vkCreateBuffer(d,&bi,NULL,&a.b));VkMemoryRequirements mr;vkGetBufferMemoryRequirements(d,a.b,&mr);VkMemoryAllocateInfo mi={.sType=VK_STRUCTURE_TYPE_MEMORY_ALLOCATE_INFO,.allocationSize=mr.size,.memoryTypeIndex=memtype(p,mr.memoryTypeBits,VK_MEMORY_PROPERTY_HOST_VISIBLE_BIT|VK_MEMORY_PROPERTY_HOST_COHERENT_BIT)};VK(vkAllocateMemory(d,&mi,NULL,&a.m));VK(vkBindBufferMemory(d,a.b,a.m,0));return a;
}
static void destroy_buf(VkDevice d,Buf a){vkDestroyBuffer(d,a.b,NULL);vkFreeMemory(d,a.m,NULL);}
static uint8_t* readfile(const char*name,size_t*n){FILE*f=fopen(name,"rb");CHECK(f);CHECK(fseek(f,0,SEEK_END)==0);long s=ftell(f);CHECK(s>=0);rewind(f);uint8_t*b=malloc(s?s:1);CHECK(b&&fread(b,1,s,f)==(size_t)s);fclose(f);*n=(size_t)s;return b;}
static VkShaderModule shader(VkDevice d,const char*file){size_t n;uint8_t*code=readfile(file,&n);CHECK(n>0&&n%4==0);VkShaderModuleCreateInfo i={.sType=VK_STRUCTURE_TYPE_SHADER_MODULE_CREATE_INFO,.codeSize=n,.pCode=(uint32_t*)code};VkShaderModule s;VK(vkCreateShaderModule(d,&i,NULL,&s));free(code);return s;}
static int prefix(const uint8_t*src,size_t n,uint32_t size,uint32_t*out){
 if(size>CAP||n>CAP||n%2||!n||!size)return 0;
 uint32_t p=0;
 for(size_t i=0;i<n/2;i++){uint32_t count=src[2*i];if(!count||count>size-p)return 0;p+=count;out[i*2]=p;out[i*2+1]=src[2*i+1];}return p==size;
}
static uint32_t fnv(const uint8_t*a,size_t n){uint32_t h=2166136261u;for(size_t i=0;i<n;i++)h=(h^a[i])*16777619u;return h;}
int main(int argc,char**argv){
 CHECK(argc==5||argc==2);negative=argc==2&&!strcmp(argv[1],"--negative");
 if(argc==2&&!negative)return 64;
 size_t n=0,decoded=0;uint8_t *packet=NULL,*raw=NULL;uint32_t* pref=NULL;uint32_t count=0;Buf a={0},b={0};
 if(!negative){packet=readfile(argv[2],&n);raw=readfile(argv[3],&decoded);if(n>CAP||decoded>CAP||!n||n%2||!decoded){fprintf(stderr,"malformed packet shape\n");return 3;}count=n/2;pref=malloc(count*8);CHECK(pref);if(!prefix(packet,n,decoded,pref)){fprintf(stderr,"malformed RLE prefix\n");return 3;}
  uint32_t tmp[8];const uint8_t bad1[]={0,4};const uint8_t bad2[]={255,1};const uint8_t bad3[]={1,4};const uint8_t bad4[]={1};CHECK(!prefix(bad1,2,4,tmp)&&!prefix(bad2,2,4,tmp)&&!prefix(bad3,2,4,tmp)&&!prefix(bad4,1,4,tmp));}
 const char* layer="VK_LAYER_KHRONOS_validation";const char* ext[]={VK_EXT_DEBUG_UTILS_EXTENSION_NAME,VK_EXT_VALIDATION_FEATURES_EXTENSION_NAME};
 VkApplicationInfo app={.sType=VK_STRUCTURE_TYPE_APPLICATION_INFO,.pApplicationName="META Atlas RLE CPU Compute",.apiVersion=VK_API_VERSION_1_1};
 VkDebugUtilsMessengerCreateInfoEXT debug={.sType=VK_STRUCTURE_TYPE_DEBUG_UTILS_MESSENGER_CREATE_INFO_EXT,.messageSeverity=VK_DEBUG_UTILS_MESSAGE_SEVERITY_ERROR_BIT_EXT,.messageType=VK_DEBUG_UTILS_MESSAGE_TYPE_GENERAL_BIT_EXT|VK_DEBUG_UTILS_MESSAGE_TYPE_VALIDATION_BIT_EXT|VK_DEBUG_UTILS_MESSAGE_TYPE_PERFORMANCE_BIT_EXT,.pfnUserCallback=debug_cb};
 VkValidationFeatureEnableEXT synch=VK_VALIDATION_FEATURE_ENABLE_SYNCHRONIZATION_VALIDATION_EXT;VkValidationFeaturesEXT features={.sType=VK_STRUCTURE_TYPE_VALIDATION_FEATURES_EXT,.pNext=&debug,.enabledValidationFeatureCount=1,.pEnabledValidationFeatures=&synch};
 VkInstanceCreateInfo ii={.sType=VK_STRUCTURE_TYPE_INSTANCE_CREATE_INFO,.pApplicationInfo=&app,.pNext=&features,.enabledLayerCount=1,.ppEnabledLayerNames=&layer,.enabledExtensionCount=2,.ppEnabledExtensionNames=ext};VkInstance inst;VK(vkCreateInstance(&ii,NULL,&inst));
 PFN_vkCreateDebugUtilsMessengerEXT cdebug=(PFN_vkCreateDebugUtilsMessengerEXT)vkGetInstanceProcAddr(inst,"vkCreateDebugUtilsMessengerEXT");PFN_vkDestroyDebugUtilsMessengerEXT ddebug=(PFN_vkDestroyDebugUtilsMessengerEXT)vkGetInstanceProcAddr(inst,"vkDestroyDebugUtilsMessengerEXT");CHECK(cdebug&&ddebug);VkDebugUtilsMessengerEXT messenger;VK(cdebug(inst,&debug,NULL,&messenger));
 uint32_t devCount=0;VK(vkEnumeratePhysicalDevices(inst,&devCount,NULL));CHECK(devCount==1);VkPhysicalDevice phys;VK(vkEnumeratePhysicalDevices(inst,&devCount,&phys));VkPhysicalDeviceProperties prop;vkGetPhysicalDeviceProperties(phys,&prop);CHECK(prop.deviceType==VK_PHYSICAL_DEVICE_TYPE_CPU);CHECK(strstr(prop.deviceName,"llvmpipe")||strstr(prop.deviceName,"lavapipe"));
 uint32_t nf=0;vkGetPhysicalDeviceQueueFamilyProperties(phys,&nf,NULL);VkQueueFamilyProperties*q=calloc(nf,sizeof(*q));CHECK(q);vkGetPhysicalDeviceQueueFamilyProperties(phys,&nf,q);uint32_t family=0;while(family<nf&&!(q[family].queueFlags&VK_QUEUE_COMPUTE_BIT))family++;CHECK(family<nf);free(q);
 float pri=1;VkDeviceQueueCreateInfo qi={.sType=VK_STRUCTURE_TYPE_DEVICE_QUEUE_CREATE_INFO,.queueFamilyIndex=family,.queueCount=1,.pQueuePriorities=&pri};VkDeviceCreateInfo di={.sType=VK_STRUCTURE_TYPE_DEVICE_CREATE_INFO,.queueCreateInfoCount=1,.pQueueCreateInfos=&qi};VkDevice d;VK(vkCreateDevice(phys,&di,NULL,&d));VkQueue queue;vkGetDeviceQueue(d,family,0,&queue);
 if(negative){VkBufferCreateInfo bad={.sType=VK_STRUCTURE_TYPE_BUFFER_CREATE_INFO,.size=0,.usage=VK_BUFFER_USAGE_TRANSFER_DST_BIT,.sharingMode=VK_SHARING_MODE_EXCLUSIVE};VkBuffer ignore=VK_NULL_HANDLE;VkResult r=vkCreateBuffer(d,&bad,NULL,&ignore);CHECK(r==VK_ERROR_VALIDATION_FAILED_EXT);CHECK(errors==1&&expected==1);vkDestroyDevice(d,NULL);ddebug(inst,messenger,NULL);vkDestroyInstance(inst,NULL);puts("VVL deliberate invalid buffer intercepted, no driver execution");return 0;}
 uint32_t words=(decoded+3)/4;a=buffer(d,phys,count*8);b=buffer(d,phys,words*4);
 void*ma,*mb;VK(vkMapMemory(d,a.m,0,a.size,0,&ma));memcpy(ma,pref,a.size);vkUnmapMemory(d,a.m);
 VK(vkMapMemory(d,b.m,0,b.size,0,&mb));memset(mb,0xaa,b.size);vkUnmapMemory(d,b.m);
 VkDescriptorSetLayoutBinding bindings[2]={{.binding=0,.descriptorType=VK_DESCRIPTOR_TYPE_STORAGE_BUFFER,.descriptorCount=1,.stageFlags=VK_SHADER_STAGE_COMPUTE_BIT},{.binding=1,.descriptorType=VK_DESCRIPTOR_TYPE_STORAGE_BUFFER,.descriptorCount=1,.stageFlags=VK_SHADER_STAGE_COMPUTE_BIT}};VkDescriptorSetLayoutCreateInfo dsi={.sType=VK_STRUCTURE_TYPE_DESCRIPTOR_SET_LAYOUT_CREATE_INFO,.bindingCount=2,.pBindings=bindings};VkDescriptorSetLayout ds;VK(vkCreateDescriptorSetLayout(d,&dsi,NULL,&ds));
 VkPushConstantRange pr={.stageFlags=VK_SHADER_STAGE_COMPUTE_BIT,.offset=0,.size=8};VkPipelineLayoutCreateInfo pli={.sType=VK_STRUCTURE_TYPE_PIPELINE_LAYOUT_CREATE_INFO,.setLayoutCount=1,.pSetLayouts=&ds,.pushConstantRangeCount=1,.pPushConstantRanges=&pr};VkPipelineLayout pl;VK(vkCreatePipelineLayout(d,&pli,NULL,&pl));
 VkShaderModule sm=shader(d,argv[1]);VkPipelineShaderStageCreateInfo st={.sType=VK_STRUCTURE_TYPE_PIPELINE_SHADER_STAGE_CREATE_INFO,.stage=VK_SHADER_STAGE_COMPUTE_BIT,.module=sm,.pName="main"};VkComputePipelineCreateInfo pci={.sType=VK_STRUCTURE_TYPE_COMPUTE_PIPELINE_CREATE_INFO,.stage=st,.layout=pl};VkPipeline pipe;VK(vkCreateComputePipelines(d,VK_NULL_HANDLE,1,&pci,NULL,&pipe));
 VkDescriptorPoolSize ps={.type=VK_DESCRIPTOR_TYPE_STORAGE_BUFFER,.descriptorCount=2};VkDescriptorPoolCreateInfo dpi={.sType=VK_STRUCTURE_TYPE_DESCRIPTOR_POOL_CREATE_INFO,.maxSets=1,.poolSizeCount=1,.pPoolSizes=&ps};VkDescriptorPool dp;VK(vkCreateDescriptorPool(d,&dpi,NULL,&dp));
 VkDescriptorSetAllocateInfo da={.sType=VK_STRUCTURE_TYPE_DESCRIPTOR_SET_ALLOCATE_INFO,.descriptorPool=dp,.descriptorSetCount=1,.pSetLayouts=&ds};VkDescriptorSet set;VK(vkAllocateDescriptorSets(d,&da,&set));
 VkDescriptorBufferInfo bi[2]={{a.b,0,a.size},{b.b,0,b.size}};VkWriteDescriptorSet wr[2]={{.sType=VK_STRUCTURE_TYPE_WRITE_DESCRIPTOR_SET,.dstSet=set,.dstBinding=0,.descriptorCount=1,.descriptorType=VK_DESCRIPTOR_TYPE_STORAGE_BUFFER,.pBufferInfo=&bi[0]},{.sType=VK_STRUCTURE_TYPE_WRITE_DESCRIPTOR_SET,.dstSet=set,.dstBinding=1,.descriptorCount=1,.descriptorType=VK_DESCRIPTOR_TYPE_STORAGE_BUFFER,.pBufferInfo=&bi[1]}};vkUpdateDescriptorSets(d,2,wr,0,NULL);
 VkCommandPoolCreateInfo cpi={.sType=VK_STRUCTURE_TYPE_COMMAND_POOL_CREATE_INFO,.queueFamilyIndex=family};VkCommandPool cp;VK(vkCreateCommandPool(d,&cpi,NULL,&cp));VkCommandBufferAllocateInfo cai={.sType=VK_STRUCTURE_TYPE_COMMAND_BUFFER_ALLOCATE_INFO,.commandPool=cp,.level=VK_COMMAND_BUFFER_LEVEL_PRIMARY,.commandBufferCount=1};VkCommandBuffer cmd;VK(vkAllocateCommandBuffers(d,&cai,&cmd));
 VkCommandBufferBeginInfo cb={.sType=VK_STRUCTURE_TYPE_COMMAND_BUFFER_BEGIN_INFO,.flags=VK_COMMAND_BUFFER_USAGE_ONE_TIME_SUBMIT_BIT};VK(vkBeginCommandBuffer(cmd,&cb));
 VkBufferMemoryBarrier pre[2]={{.sType=VK_STRUCTURE_TYPE_BUFFER_MEMORY_BARRIER,.srcAccessMask=VK_ACCESS_HOST_WRITE_BIT,.dstAccessMask=VK_ACCESS_SHADER_READ_BIT,.srcQueueFamilyIndex=VK_QUEUE_FAMILY_IGNORED,.dstQueueFamilyIndex=VK_QUEUE_FAMILY_IGNORED,.buffer=a.b,.offset=0,.size=VK_WHOLE_SIZE},{.sType=VK_STRUCTURE_TYPE_BUFFER_MEMORY_BARRIER,.srcAccessMask=VK_ACCESS_HOST_WRITE_BIT,.dstAccessMask=VK_ACCESS_SHADER_WRITE_BIT,.srcQueueFamilyIndex=VK_QUEUE_FAMILY_IGNORED,.dstQueueFamilyIndex=VK_QUEUE_FAMILY_IGNORED,.buffer=b.b,.offset=0,.size=VK_WHOLE_SIZE}};
 vkCmdPipelineBarrier(cmd,VK_PIPELINE_STAGE_HOST_BIT,VK_PIPELINE_STAGE_COMPUTE_SHADER_BIT,0,0,NULL,2,pre,0,NULL);
 vkCmdBindPipeline(cmd,VK_PIPELINE_BIND_POINT_COMPUTE,pipe);vkCmdBindDescriptorSets(cmd,VK_PIPELINE_BIND_POINT_COMPUTE,pl,0,1,&set,0,NULL);uint32_t push[2]={count,(uint32_t)decoded};vkCmdPushConstants(cmd,pl,VK_SHADER_STAGE_COMPUTE_BIT,0,8,push);vkCmdDispatch(cmd,(words+63)/64,1,1);
 VkBufferMemoryBarrier post={.sType=VK_STRUCTURE_TYPE_BUFFER_MEMORY_BARRIER,.srcAccessMask=VK_ACCESS_SHADER_WRITE_BIT,.dstAccessMask=VK_ACCESS_HOST_READ_BIT,.srcQueueFamilyIndex=VK_QUEUE_FAMILY_IGNORED,.dstQueueFamilyIndex=VK_QUEUE_FAMILY_IGNORED,.buffer=b.b,.offset=0,.size=VK_WHOLE_SIZE};vkCmdPipelineBarrier(cmd,VK_PIPELINE_STAGE_COMPUTE_SHADER_BIT,VK_PIPELINE_STAGE_HOST_BIT,0,0,NULL,1,&post,0,NULL);VK(vkEndCommandBuffer(cmd));
 VkSubmitInfo si={.sType=VK_STRUCTURE_TYPE_SUBMIT_INFO,.commandBufferCount=1,.pCommandBuffers=&cmd};struct timespec t0,t1;clock_gettime(CLOCK_MONOTONIC,&t0);VK(vkQueueSubmit(queue,1,&si,VK_NULL_HANDLE));VK(vkQueueWaitIdle(queue));clock_gettime(CLOCK_MONOTONIC,&t1);double ms=(t1.tv_sec-t0.tv_sec)*1000.+(t1.tv_nsec-t0.tv_nsec)/1e6;
 VK(vkMapMemory(d,b.m,0,b.size,0,&mb));uint32_t*wordsOut=mb;uint8_t*result=malloc(decoded);CHECK(result);for(size_t i=0;i<decoded;i++)result[i]=(wordsOut[i/4]>>(8*(i%4)))&255u;vkUnmapMemory(d,b.m);int equal=!memcmp(raw,result,decoded);uint32_t h=fnv(result,decoded);
 CHECK(equal);FILE*f=fopen(argv[4],"wb");CHECK(f&&fwrite(result,1,decoded,f)==decoded);fclose(f);printf("{\"device\":\"%s\",\"physicalDeviceType\":\"CPU\",\"decodedBytes\":%zu,\"packetBytes\":%zu,\"prefixBytes\":%u,\"runs\":%u,\"dispatchGroups\":%u,\"shaderOutputExact\":true,\"fnv32\":%u,\"queueSubmitWaitMs\":%.6f,\"vvlCoreSyncErrors\":%d,\"hostNegativeTests\":4}\n",prop.deviceName,decoded,n,count*8,count,(words+63)/64,h,ms,errors);
 vkDestroyCommandPool(d,cp,NULL);vkDestroyDescriptorPool(d,dp,NULL);vkDestroyPipeline(d,pipe,NULL);vkDestroyShaderModule(d,sm,NULL);vkDestroyPipelineLayout(d,pl,NULL);vkDestroyDescriptorSetLayout(d,ds,NULL);destroy_buf(d,b);destroy_buf(d,a);vkDestroyDevice(d,NULL);ddebug(inst,messenger,NULL);vkDestroyInstance(inst,NULL);CHECK(errors==0);free(pref);free(packet);free(raw);free(result);return 0;
}
