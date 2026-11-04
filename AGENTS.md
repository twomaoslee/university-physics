# 大学物理 B（一）课程网站

- 教师于2026-11-04要求参照量子光学搭建大学物理课程网站，使用 B1 的大纲与日历。采用独立 GitHub Pages 仓库 `twomaoslee/university-physics`，地址 `https://zimin.li/university-physics/`。不得设置课程 CNAME 或覆盖个人主页。
- **教师随后明确要求：本地课件先不要上传，后续要制作 HTML 课件。** 当前仅发布课程介绍、章节安排、考核信息、教学大纲与教学日历。九个章节只显示介绍与“HTML 课件待发布”，不得发布原有课件 PDF、PPTX、压缩包、课件正文搜索索引、试制 HTML 或其素材。
- `materials.json` 是唯一清单。chapter 类型必须保持 awaiting_html，且不含 source/file；document 类型当前仅允许 syllabus 与 calendar。新增 HTML 课件时按教师届时明确授权修改清单与打包方式，不因本地文件存在自动发布。
- 不上传考试卷、考试答案、成绩、学生答题纸、内部审查、本地绝对路径。练习册与复习资料本轮也不发布。
- 课程概况据一般类大纲（64学时、4学分）。教学日历原件另含信息类（56学时、含相对论），不可混用。课时与周次分别注明来源，保留原教材章号。
- 维护源文件，运行 `python3 scripts/build.py` 与 `python3 scripts/check.py`。不直接编辑 dist。脚本拦截课件 PDF 或其搜索数据；仅将两份教学文件逐字节复制到发布目录。
- 验收实际桌面及手机布局、单元筛选、章节搜索、教学文件阅读。记录保存在 release-readiness.json；截图和内部历史在 qa，排除发布。
- GitHub Actions 只检查并发布 dist，不读取父目录。PDF.js 5.4.449、本地字体、CMap、WASM 与许可证仅用于大纲和日历阅读。
