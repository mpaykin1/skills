// ABI declarations derived from public libpng v1.6.48 png.h; no library implementation copied.
// Link actual installed libpng16.so.16. Check version before use.
#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
typedef struct {void *opaque;uint32_t version,width,height,format,flags,colormap_entries,warning_or_error;char message[64];} png_image;
extern unsigned int png_access_version_number(void);
extern int png_image_begin_read_from_memory(png_image*,const void*,size_t);
extern int png_image_finish_read(png_image*,const void*,void*,int32_t,void*);
extern void png_image_free(png_image*);
static uint64_t tick(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return (uint64_t)t.tv_sec*1000000000+t.tv_nsec;}
static unsigned char* read_file(const char *p,size_t *len){FILE*f=fopen(p,"rb");if(!f)return NULL;fseek(f,0,SEEK_END);long n=ftell(f);rewind(f);if(n<0||n>64*1024*1024){fclose(f);return NULL;}unsigned char*b=malloc((size_t)n+1);if(!b||fread(b,1,n,f)!=(size_t)n){fclose(f);free(b);return NULL;}fclose(f);*len=n;return b;}
int main(int argc,char**argv){if(argc!=4||png_access_version_number()!=10648)return 2;size_t n,m;unsigned char*d=read_file(argv[1],&n),*expect=read_file(argv[2],&m);if(!d||!expect)return 3;int count=atoi(argv[3]);if(count<1||count>500)return 4;
for(int i=0;i<count;i++){uint64_t a=tick();png_image im={0};im.version=1;if(!png_image_begin_read_from_memory(&im,d,n))return 5;if(!im.width||!im.height||(uint64_t)im.width*im.height>16000000){png_image_free(&im);return 6;}im.format=3;size_t bytes=(size_t)im.width*im.height*4;unsigned char*out=malloc(bytes);if(!out||!png_image_finish_read(&im,NULL,out,0,NULL)){png_image_free(&im);free(out);return 7;}uint64_t b=tick();if(bytes!=m||memcmp(out,expect,m))return 8;printf("%d %llu %u %u %zu\n",i,(unsigned long long)(b-a),im.width,im.height,bytes);png_image_free(&im);free(out);}
free(d);free(expect);return 0;}
