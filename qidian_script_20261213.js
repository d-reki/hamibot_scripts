/*** 
    脚本名称：qidian_script.js
    功能描述：用于qidian视频任务、限时广告加点任务、当日玩游戏10分钟任务
    作    者：reki (modified)
    更新日期：2026-12-13
    日志：新增【限时】广告·加点！连续广告任务与当日玩游戏10分钟任务逻辑
***/
// 无障碍启动
startAuto();
// 引入必要的模块和设置
let view_video_total = 0; // 统计观看视频数量
let loop_stop_total = 0; // 视频循环停止次数
let us_execution_count = 0; // 解锁屏幕执行次数
let main_execution_count = 0; // 主程序执行次数
const ad_time = 15; // 默认等待15s广告
const max_execution_count = 5; // 主程序最大执行次数
const default_width = 1080;  // 默认屏幕宽度
const default_height = 1920;  // 默认屏幕高度
const { unlock_pwd } = hamibot.env; // 屏幕密码
// const { select_tasks } = hamibot.env; // 执行任务
const screen_width = getDeviceWidth();  // 屏幕宽度
const screen_height = getDeviceHeight();  // 屏幕高度
const QIDIAN_PKG = "com.qidian.QDReader";
console.log("=====================");
console.log(`获取屏幕宽度：${screen_width}，高度：${screen_height}`);
console.setSize(screen_width / 2, screen_height / 2);
console.setPosition(0, screen_height / 8);
console.show();
// 主程序
main();
// 主程序入口	
function main(){
    // 首次点亮并解锁手机
    let us_flag = unlockScreen();
    while (!us_flag){
        us_execution_count ++;
        console.log(`解锁屏幕失败，等待尝试第${us_execution_count}重新解锁`);
        sleep(3000);
        us_flag = unlockScreen();
        if (us_execution_count > max_execution_count){
            console.log(`解锁屏幕失败次数过多,退出任务`);
            break;
        };
    };
    // 解锁屏幕状态再执行任务
    if (us_flag){
        let start_status = startApp("起点读书");
        if (start_status) {
            closeStartupWindow();
            let finished = executeWelfareTask();
            if (finished) {
                lockScreenAndExit();
            }
        } else {
            lockScreenAndExit();
        }
    } else {
        lockScreenAndExit();
    }
};
// 重新运行主程序
function retryMain() {
    main_execution_count++;
    if (main_execution_count <= max_execution_count) {
        setTimeout(main, 5000);
    } else {
        console.log("已达到最大尝试次数, 停止任务并熄屏");
        lockScreenAndExit();
    };
};
// 任务全部完成后关闭控制台、熄屏并退出脚本
function lockScreenAndExit() {
    try {
        console.log("=====================");
        console.log("全部任务流程结束，准备熄灭屏幕并关闭脚本...");
        device.cancelKeepingAwake();
        sleep(1500);
        console.hide();
        sleep(500);
        // 回到桌面避免应用持续在前台耗电
        home();
        sleep(800);
        // Android 9+ 免 Root 无障碍熄屏/锁屏
        try {
            importClass(android.accessibilityservice.AccessibilityService);
            let svc = runtime.accessibilityBridge.getService();
            if (svc) {
                svc.performGlobalAction(AccessibilityService.GLOBAL_ACTION_LOCK_SCREEN);
            }
        } catch (lockErr) {
            console.error("调用无障碍锁屏失败：", lockErr);
        }
    } catch (e) {
        console.error("收尾熄屏出错：", e);
    } finally {
        try {
            hamibot.exit();
        } catch (e2) {
            exit();
        }
    }
}
// 启动无障碍
function startAuto(){
    if (!isActuallyLocked()){
        // console.log("启动等待无障碍");
        auto.waitFor();
    } else {
        // console.log("启动定时无障碍");
        auto();
    };
}
// 尝试启动应用
function startApp(app_name) {
    try {
        console.log("=====================");
        console.log(`切换程序到：“${app_name}”`);
        let success_app = launchApp(app_name);
        if (success_app) {
            console.log("=====================");
            return true;
        } else {
            console.log(`程序：“${app_name}”，启动状态：失败`);
            console.log("=====================");
        }
        return false;
    } catch (e) {
        console.error("启动应用出错：", e);
        return false;
    }
};
// 关闭启动任务前的弹窗(不一定有用)
function closeStartupWindow(){
    // 跳过开屏广告
    clickElementLoop(textContains("跳过").findOne(1000));
    // clickElementLoop(id("button_text_id").findOne(500));
    // 弹窗1
    if (textContains("青少年模式").findOne(500)){
        clickElementLoop(text("我知道了").findOne(500));
    };
    // 弹窗2
    clickElementLoop(id("imgClose").findOne(500));
    // 通知弹窗
    clickElementLoop(id("systemNotificationBottomDialogClose").findOne(500));
};
// 执行起点福利任务
function executeWelfareTask() {
    console.log("=====================");
    console.log("开始进入福利中心");
    if (!ensureInWelfareCenter()) {
        if (text("领福利").findOne(500)){
            clickElementCenter(text("领福利").findOne(500),true);
        } else {
            clickElementLoop(text("我").findOne(500),true);
        }
        let flzx = text("福利中心").findOne(2000);
        if (flzx && !text("激励任务").findOne(1000)){
            clickElementCenter(flzx,true);
        }
    }
    // 判断是否在福利中心页面
    if (isInWelfareCenter() || text("激励任务").findOne(4000)) {
        // 保持屏幕常亮 30 分钟,防止做广告+游戏任务中途息屏
        device.keepScreenOn(60 * 1000 * 30);
        let start_time = new Date();
        // 1. 原有激励视频任务
        watchVideos();
        // 2. 新增：【限时】广告·加点！任务
        executeAdBonusTask();
        // 3. 新增：当日玩游戏10分钟任务
        executePlayGameTask();
        console.log("福利任务已完成");
        let end_time = new Date();
        console.log(`任务总耗时: ${((end_time - start_time) / 1000).toFixed(2)}s`);
        console.log("=====================");
        // 关闭屏幕常亮
        device.cancelKeepingAwake();
        sleep(2000);
        return true;
    } else {
        console.log(`未找到福利中心, 第${main_execution_count}尝试重启任务或自行前往视频任务页面`);
        retryMain();
        return false;
    }
};
// 观看视频
function watchVideos() {
    // 点击一下左上角起点白泽,防止其他弹窗弹出影响看视频
    clickElementCenter(className("android.widget.Image").clickable(true).boundsInside(0,0,screen_width /2 ,screen_height/4).findOne(500),true);
    // 获取所选任务,判断是否只执行激励任务
    let watch_flag = null;
    console.log("开始执行所有视频任务");
    while (text("去完成").findOnce()) {
        // 只要激励任务里面找到4个已领取就算完成视频任务
        if (getTaskFlag(4)){
            console.log("视频任务已全部完成");
            console.log("=====================");
            return;
        }

        // 先检测一下“知道了按钮”是否关闭
        let close_btn_zdl = text("知道了").findOne(1000);
        if (close_btn_zdl) {
            clickElementCenter(close_btn_zdl);
        }
        // 通用视频任务处理
        swipeTargetElement("去完成", true);
        console.log("=====================");
        watch_flag = waitAdVideo();
        // 当出现异常或观看视频数量超过20个直接退出
        if (watch_flag == 2 || view_video_total > 20) {
            break;
        }
        console.log("=====================");
    }
}
// 等待观看广告
function waitAdVideo() {
    let watch_flag = 1;
    let error_total = 0;
    console.log("开始看广告");
    if (text("手机号绑定").findOne(500)) {
        console.log("请先绑定手机号,再执行任务");
        return 2;
    };
    // 优化广告观看逻辑，先关闭广告 -> 跳转广告
    sleep(1000);
    clickElementClose(); // 关闭广告
    sleep(1000);
    continueWatchAd(); // 跳转广告
    click(screen_width * 0.5, screen_height * 0.57);
  	console.log(`等待广告：${ad_time}秒`);
  	sleep(ad_time*1000);
    // 返回退出
    closeWatchAd();
    if (textContains("领奖上限").findOne(500)) {
        console.log("当前设备已超过领奖上限,退出");
        watch_flag = 2;
    };
    if (textEndsWith("完成拼图").findOne(500)){
        console.log("出现验证码,请过段时间再执行")
        watch_flag = 2;
    };
    while (!text("激励任务").findOne(3000) && error_total < 5){
        let stop_time = parseInt(random(2,3));
      	let flzx = text("福利中心").findOne(1000);
        if (flzx){
            console.log(`检测到未在任务页，等待${stop_time}s后尝试进入任务`);
            sleep(stop_time * 1000);
            clickElementCenter(flzx,true);
        } else {
            let continue_ad_btn = continueWatchAd();
            if (continue_ad_btn){
                console.log(`广告未完成，等待广告：${ad_time}秒`);
  	            sleep(ad_time*1000);
                closeWatchAd();
            } else {
                console.log(`广告未完成，等待重新观看`);
                waitAdVideo();
            };  
        };
        error_total++;
    };
    view_video_total++;
  	loop_stop_total = 0;
    console.log(`结束看广告，已看视频：${view_video_total}个`);
    return watch_flag;
}; 

// 判断广告是否观看完，未完成的则继续观看
function continueWatchAd(){
    let continue_ad_btn = className("android.view.ViewGroup").depth(11).drawingOrder(5).findOne(2000);
    if (continue_ad_btn){
        clickElementCenter(continue_ad_btn);
        return true;
    } else {
        continue_ad_btn = className("android.view.ViewGroup").depth(11).drawingOrder(6).findOnce(2000);
        if (continue_ad_btn){
            clickElementCenter(continue_ad_btn);
            return true;
        }
    }
    return false;
};

// 判断任务是否完成
function getTaskFlag(task_num) {
    // 优先在福利中心视频任务容器 id="video" 内统计“已领取”数量（WebView HTML id 无包名前缀，需用 idMatches）
    let video_box = idMatches(/^video$/).findOne(1000);
    if (video_box) {
        let claimed = video_box.find(text("已领取"));
        let count = claimed ? claimed.length : 0;
        console.log(`视频区“已领取”数量：${count}`);
        return count >= task_num;
    }
    // 备选：统计“激励任务”到“限时福利”之间的“已领取”数量
    let jl_task_btn = text("激励任务").findOne(1000);
    if (!jl_task_btn) {
        console.log("未找到任何“激励任务”控件");
        return false;
    }
    let xsfl = text("限时福利").findOnce();
    let topY = jl_task_btn.bounds().top - 50;
    let botY = xsfl ? xsfl.bounds().top : screen_height;
    let allClaimed = text("已领取").find();
    let count = 0;
    for (let i = 0; i < allClaimed.length; i++) {
        let b = allClaimed[i].bounds();
        if (b.top >= topY && b.top < botY) {
            count++;
        }
    }
    console.log(`激励任务区“已领取”数量：${count}`);
    return count >= task_num;
};

// =====================================================================
// 新增模块通用工具：福利中心导航 / 滚动定位任务行 / 按钮状态识别
// =====================================================================

// 关闭福利中心常见“知道了”弹窗
function closeZdlPopup() {
    let zdl = text("知道了").findOne(800);
    if (zdl) {
        console.log("关闭“知道了”弹窗");
        clickElementCenter(zdl, true);
        sleep(800);
        return true;
    }
    return false;
}

// 判断当前是否处于福利中心页面
function isInWelfareCenter() {
    return !!(text("激励任务").findOnce() || textContains("广告·加点").findOnce() || text("完成任务得奖励").findOnce() || text("限时福利").findOnce());
}

// 确保回到起点福利中心页面
function ensureInWelfareCenter() {
    let clickedMeTab = false;
    for (let i = 0; i < 10; i++) {
        closeZdlPopup();
        if (isInWelfareCenter()) {
            return true;
        }
        if (currentPackage() !== QIDIAN_PKG) {
            startApp("起点读书");
            sleep(2000);
            continue;
        }
        // 如果停留在遗留广告页，先点右上角关闭
        let adClose = desc("点击退出关闭视频").findOnce();
        if (adClose) {
            console.log("关闭遗留广告页...");
            clickElementCenter(adClose, true);
            sleep(1500);
            continue;
        }
        // 如果停留在广告落地页（如淘宝精选 ADActivity），优先点左上角 X 关闭
        let act = currentActivity() || "";
        if (act.indexOf("ADActivity") !== -1 && act.indexOf("Rewardvideo") === -1) {
            let closeImg = className("android.widget.ImageView").clickable(true).boundsInside(50, 35, 220, 165).findOnce();
            if (closeImg) {
                clickElementCenter(closeImg, true);
            } else {
                back();
            }
            sleep(1500);
            continue;
        }

        // 位于主界面（MainGroupActivity）时，因为“书架”和“我”Fragment 叠加，必须先点一次右下角“我”标签再点“福利中心”
        let me_tab = text("我").boundsInside(Math.floor(screen_width * 0.7), Math.floor(screen_height * 0.85), screen_width, screen_height).findOnce();
        if (me_tab) {
            if (!clickedMeTab) {
                console.log("位于主界面，先点击底部导航栏「我」标签");
                let p = me_tab.parent();
                clickElementCenter(p || me_tab, true);
                clickedMeTab = true;
                sleep(1800);
                continue;
            }
            let flzx = text("福利中心").boundsInside(0, 200, screen_width, screen_height - 150).findOnce();
            if (flzx) {
                console.log("点击「我」页面中的「福利中心」入口");
                clickElementCenter(flzx, true);
                sleep(3000);
                continue;
            }
            // 未找到福利中心则重置标记再点一次“我”
            clickedMeTab = false;
            continue;
        }

        let back_btn = id("com.qidian.QDReader:id/btnBack").findOnce();
        if (back_btn) {
            clickElementCenter(back_btn, true);
        } else {
            back();
        }
        sleep(1800);
    }
    return isInWelfareCenter();
}

// 将福利中心中指定关键字的任务滚动到屏幕可视中部区域
function scrollTaskIntoView(keyword) {
    console.hide();
    sleep(300);
    let target = textContains(keyword).findOne(1500);
    if (!target) {
        // 先尝试向上滑动回到顶部再往下找
        for (let up = 0; up < 3 && !target; up++) {
            swipe(screen_width * 0.5, screen_height * 0.3, screen_width * 0.5, screen_height * 0.8, 400);
            sleep(700);
            target = textContains(keyword).findOnce();
        }
        for (let dn = 0; dn < 6 && !target; dn++) {
            swipe(screen_width * 0.5, screen_height * 0.75, screen_width * 0.5, screen_height * 0.25, 400);
            sleep(700);
            target = textContains(keyword).findOnce();
        }
    }
    if (!target) {
        console.show();
        return null;
    }

    const safe_top = 240;
    const safe_bottom = screen_height - 320;
    for (let i = 0; i < 10; i++) {
        let b = target.bounds();
        // 注意：WebView 屏幕外节点有时 bottom 会被裁剪为 screen_height，因此同时检查 top
        let is_visible = (b.top >= safe_top && b.top <= safe_bottom && b.bottom > b.top && b.bottom <= screen_height - 150);
        if (is_visible) {
            break;
        }
        if (b.top > safe_bottom || b.bottom > screen_height - 150) {
            // 目标在下方，向上滑（内容上移）
            let dist = Math.min(700, Math.max(300, b.top - screen_height * 0.45));
            let y1 = screen_height * 0.75;
            let y2 = Math.max(200, y1 - dist);
            swipe(screen_width * 0.5, y1, screen_width * 0.5, y2, random(380, 550));
        } else {
            // 目标在上方，向下滑（内容下移）
            let dist = Math.min(700, Math.max(300, screen_height * 0.45 - b.top));
            let y1 = screen_height * 0.30;
            let y2 = Math.min(screen_height - 200, y1 + dist);
            swipe(screen_width * 0.5, y1, screen_width * 0.5, y2, random(380, 550));
        }
        sleep(800);
        target = textContains(keyword).findOne(1500);
        if (!target) break;
    }
    console.show();
    return target;
}

// 获取指定任务行右侧对应的操作按钮（去完成 / 领取奖励 / 领奖励 / 领取 / 已领取 / 去阅读）
function findTaskRowInfo(keyword, rowId) {
    let titleNode = scrollTaskIntoView(keyword);
    if (!titleNode) {
        return null;
    }
    let tb = titleNode.bounds();
    let titleCenterY = (tb.top + tb.bottom) / 2;

    // 优先在明确的行容器 id 内找按钮（WebView HTML id 无包名前缀，需用 idMatches）
    let candidates = [];
    if (rowId) {
        let rowBox = idMatches(new RegExp("^" + rowId + "$")).findOnce();
        if (rowBox) {
            let btns = rowBox.find(textMatches(/^(去完成|已领取|领奖励|领取奖励|领取|去阅读|去看看)$/));
            if (btns && btns.length > 0) {
                for (let i = 0; i < btns.length; i++) candidates.push(btns[i]);
            }
        }
    }

    // 通用方式：查找屏幕右侧与标题同水平带内的状态按钮
    if (candidates.length === 0) {
        let allBtns = textMatches(/^(去完成|已领取|领奖励|领取奖励|领取|去阅读|去看看)$/).find();
        for (let i = 0; i < allBtns.length; i++) {
            let btn = allBtns[i];
            let bb = btn.bounds();
            if (bb.left >= screen_width * 0.65 && bb.bottom > bb.top && bb.top > 100 && bb.bottom < screen_height - 50) {
                let dy = Math.abs((bb.top + bb.bottom) / 2 - titleCenterY);
                if (dy <= 130) {
                    candidates.push(btn);
                }
            }
        }
    }

    if (candidates.length === 0) {
        return { titleNode: titleNode, btnNode: null, btnText: "", subtitle: "" };
    }
    // 选 Y 距离标题最近的按钮
    candidates.sort(function (a, b) {
        let da = Math.abs((a.bounds().top + a.bounds().bottom) / 2 - titleCenterY);
        let db = Math.abs((b.bounds().top + b.bounds().bottom) / 2 - titleCenterY);
        return da - db;
    });
    let bestBtn = candidates[0];

    // 顺带读取同任务行的副标题（如“再玩8分钟可获得”、“再完成1个广告任务得10点章节卡”）
    let subtitle = "";
    try {
        let subNodes = boundsInside(0, tb.top - 10, screen_width * 0.75, tb.bottom + 120).className("android.widget.TextView").find();
        for (let i = 0; i < subNodes.length; i++) {
            let t = subNodes[i].text() || "";
            if (t && t.indexOf(keyword) === -1 && t.length > 2) {
                subtitle += (subtitle ? " " : "") + t;
            }
        }
    } catch (e) {}

    return {
        titleNode: titleNode,
        btnNode: bestBtn,
        btnText: bestBtn.text() || "",
        subtitle: subtitle
    };
}

// =====================================================================
// 新增模块 1：【限时】广告·加点！任务
// =====================================================================

function executeAdBonusTask() {
    console.log("=====================");
    console.log("开始检查【限时】广告·加点任务");
    if (!ensureInWelfareCenter()) {
        console.log("无法返回福利中心，跳过广告·加点任务");
        return;
    }

    const maxRounds = 10;
    const maxReadUnlocks = 3;
    let readUnlockCount = 0;

    for (let round = 1; round <= maxRounds; round++) {
        closeZdlPopup();
        let info = findTaskRowInfo("广告·加点", null);
        if (!info || !info.btnNode) {
            console.log("未找到【限时】广告·加点任务或按钮，结束该任务");
            break;
        }
        console.log(`【限时】广告·加点 [第${round}轮] 按钮:「${info.btnText}」 说明:「${info.subtitle}」`);

        if (info.btnText === "已领取") {
            console.log("【限时】广告·加点任务已领取，全部完成！");
            break;
        }
        if (info.btnText === "去阅读") {
            // 解析需要阅读的分钟数（如“再阅读1分钟解锁福利任务” -> 1）
            let needReadMin = 1;
            let rm = info.subtitle.match(/阅读\s*(\d+)\s*分钟/);
            if (rm && rm[1]) {
                let parsedMin = parseInt(rm[1], 10);
                if (!isNaN(parsedMin) && parsedMin > 0) {
                    needReadMin = parsedMin;
                }
            }
            if (needReadMin > 5) {
                console.log(`解锁需阅读 ${needReadMin} 分钟（超过5分钟上限），暂不自动解锁，结束广告·加点任务`);
                break;
            }
            if (readUnlockCount >= maxReadUnlocks) {
                console.log(`已达到最大阅读解锁次数(${maxReadUnlocks}次)，结束广告·加点任务`);
                break;
            }
            readUnlockCount++;
            console.log(`开始第 ${readUnlockCount} 次阅读解锁（需阅读 ${needReadMin} 分钟）...`);
            clickElementCenter(info.btnNode, true);
            sleep(2500);
            let unlocked = readBookToUnlock(needReadMin);
            if (!ensureInWelfareCenter()) {
                console.log("阅读后未能返回福利中心，结束广告·加点任务");
                break;
            }
            sleep(1500);
            if (!unlocked) {
                console.log("未能成功进入阅读页，结束广告·加点任务");
                break;
            }
            continue;
        }
        if (info.btnText === "领取" || info.btnText === "领奖励" || info.btnText === "领取奖励") {
            console.log(`点击「${info.btnText}」领取广告·加点奖励`);
            clickElementCenter(info.btnNode, true);
            sleep(2000);
            closeZdlPopup();
            continue;
        }
        if (info.btnText === "去完成") {
            console.log("点击【限时】广告·加点 -> 去完成");
            clickElementCenter(info.btnNode, true);
            sleep(3500);
            let res = handleAdBonusFeed();
            sleep(2000);
            closeZdlPopup();
            if (res === "STOP") {
                console.log("广告·加点触发上限或验证码，停止执行");
                break;
            }
            if (!ensureInWelfareCenter()) {
                console.log("退出广告后未能回到福利中心，结束广告·加点任务");
                break;
            }
            continue;
        }
        console.log(`未知按钮状态「${info.btnText}」，退出广告·加点任务`);
        break;
    }
    console.log("=====================");
}

// 检测当前阅读页是否处于未订阅的付费章节
function isUnsubscribedChapter() {
    return !!(
        id("com.qidian.QDReader:id/text_read_buy_capter_this_title").findOnce()
        || textContains("订阅本章").findOnce()
        || text("批量订阅").findOnce()
    );
}

// 当前章节未订阅时，打开阅读菜单 -> 目录 -> 跳转顶部 -> 点击第一章
function switchToFirstChapter() {
    console.log("检测到当前章节未订阅，准备通过目录切换到本书第一章...");
    for (let retry = 0; retry < 2; retry++) {
        // 1. 若尚未打开目录页，先呼出阅读菜单并点击“目录”
        if (!id("com.qidian.QDReader:id/layoutChapterLocation").findOnce() && !id("com.qidian.QDReader:id/txvChapterName").findOnce()) {
            let catalogueBtn = id("com.qidian.QDReader:id/layoutCatalogue").findOnce() || text("目录").boundsInside(0, Math.floor(screen_height * 0.8), screen_width, screen_height).findOnce();
            if (!catalogueBtn) {
                // 点画面中上部呼出菜单（避开底部付费订阅栏）
                console.hide();
                sleep(200);
                click(Math.floor(screen_width * 0.5), Math.floor(screen_height * 0.45));
                sleep(1000);
                console.show();
                catalogueBtn = id("com.qidian.QDReader:id/layoutCatalogue").findOne(2000)
                    || text("目录").boundsInside(0, Math.floor(screen_height * 0.8), screen_width, screen_height).findOne(1500);
            }
            if (!catalogueBtn) {
                console.log("未找到阅读菜单「目录」按钮，重试...");
                continue;
            }
            console.log("点击「目录」进入章节列表");
            clickElementCenter(catalogueBtn, true);
            sleep(1800);
        }

        // 2. 利用目录右上角定位按钮（去底部 -> 去顶部 -> 去当前）快速跳到目录顶部
        for (let locStep = 0; locStep < 3; locStep++) {
            let ch1 = id("com.qidian.QDReader:id/txvChapterName")
                .textMatches(/^第[一1]章.*/)
                .boundsInside(0, 200, screen_width, screen_height - 180)
                .findOnce();
            if (ch1) {
                break;
            }
            let locBtn = id("com.qidian.QDReader:id/layoutChapterLocation").findOnce();
            let locTxtNode = id("com.qidian.QDReader:id/tvChapterLocation").findOnce();
            let locTxt = locTxtNode ? (locTxtNode.text() || "") : "";
            if (locBtn) {
                console.log(`目录定位按钮当前为「${locTxt}」，点击跳转目录顶部`);
                clickElementCenter(locBtn, true);
                sleep(1000);
                if (locTxt === "去顶部") {
                    break;
                }
            } else {
                // 兜底：向下滑动目录拉回顶部
                console.hide();
                swipe(screen_width * 0.5, screen_height * 0.30, screen_width * 0.5, screen_height * 0.82, 250);
                sleep(800);
                console.show();
            }
        }

        // 3. 查找并点击第一章（优先匹配“第一章/第1章”，其次匹配第一个含“章”的免费章节）
        let targetChapter = id("com.qidian.QDReader:id/txvChapterName")
            .textMatches(/^第[一1]章.*/)
            .boundsInside(0, 200, screen_width, screen_height - 180)
            .findOnce();
        if (!targetChapter) {
            let allCh = id("com.qidian.QDReader:id/txvChapterName").boundsInside(0, 200, screen_width, screen_height - 180).find();
            for (let i = 0; i < allCh.length; i++) {
                let t = allCh[i].text() || "";
                if (t.indexOf("章") !== -1 && t.indexOf("设定") === -1 && t.indexOf("感言") === -1) {
                    targetChapter = allCh[i];
                    break;
                }
            }
            if (!targetChapter && allCh.length > 0) {
                targetChapter = allCh[Math.min(1, allCh.length - 1)];
            }
        }

        if (targetChapter) {
            console.log(`点击切换到免费章节：「${targetChapter.text()}」`);
            clickElementCenter(targetChapter, true);
            sleep(2500);
            if (!isUnsubscribedChapter()) {
                console.log("已成功切换到已解锁/免费第一章！");
                return true;
            }
        }
    }
    return !isUnsubscribedChapter();
}

// 点击“去阅读”后随意打开一本书，若当前章未订阅则自动切到第一章，阅读指定分钟数（+15秒余量）后退出阅读器
function readBookToUnlock(minutes) {
    console.log("正在查找并打开一本书籍进入阅读页...");
    if (!openAnyBookToRead()) {
        console.log("未成功进入书籍阅读页");
        return false;
    }

    // 等待章节加载完成（避免刚点进时仍显示“正在加载...”）
    for (let w = 0; w < 5; w++) {
        if (!textContains("正在加载").findOnce()) break;
        sleep(1000);
    }
    sleep(1000);

    // 关键检测：如果停留在未订阅的付费章节，起点不计入阅读时长，需先切到本书第一章
    if (isUnsubscribedChapter()) {
        switchToFirstChapter();
    }

    let totalSec = minutes * 60 + 15; // 多读 15 秒确保起点完成时长统计
    console.log(`已进入免费阅读页，开始阅读计时：共 ${totalSec} 秒（约 ${minutes} 分 15 秒）`);
    let startMs = Date.now();
    let endMs = startMs + totalSec * 1000;
    let stepIdx = 0;

    while (Date.now() < endMs) {
        let remainSec = Math.max(0, Math.ceil((endMs - Date.now()) / 1000));
        console.log(`阅读解锁中... 剩余约 ${remainSec} 秒`);

        // 确保起点读书在前台
        let pkg = currentPackage();
        if (pkg && pkg !== QIDIAN_PKG && pkg !== "com.hamibot.hamibot") {
            startApp("起点读书");
            sleep(1500);
        }

        // 若中途翻到了未订阅章节，立刻切回第一章
        if (isUnsubscribedChapter()) {
            switchToFirstChapter();
        } else if (stepIdx > 0) {
            // 每 15 秒左右水平左滑翻页一次，保持真实阅读活跃
            console.hide();
            sleep(200);
            swipe(Math.floor(screen_width * 0.85), Math.floor(screen_height * 0.65), Math.floor(screen_width * 0.22), Math.floor(screen_height * 0.65), 320);
            sleep(300);
            console.show();
        }
        stepIdx++;
        device.keepScreenOn(60 * 1000 * 15);
        sleep(Math.min(15000, Math.max(1000, endMs - Date.now())));
    }

    console.log("阅读计时完成，退出阅读页返回福利中心");
    exitReaderPage();
    return true;
}

// 在书架/推荐页随意打开一本书并确认进入 QDReaderActivity
function openAnyBookToRead() {
    for (let attempt = 0; attempt < 3; attempt++) {
        let act = currentActivity() || "";
        if (act.indexOf("QDReaderActivity") !== -1) {
            return true;
        }

        // 1. 优先点击书架内的真实书籍条目（id=bookLayout 且 y >= 340，自动跳过顶部推荐条与书架文件夹 bookGroupView）
        let bookLayouts = id("com.qidian.QDReader:id/bookLayout").find();
        let chosen = null;
        for (let i = 0; i < bookLayouts.length; i++) {
            let item = bookLayouts[i];
            let b = item.bounds();
            if (b.top >= 340 && b.bottom <= screen_height - 200 && b.bottom > b.top + 60) {
                // 优先选择包含章节名/书名的正常书籍
                if (item.findOne(id("com.qidian.QDReader:id/tvChapterName")) || item.findOne(id("com.qidian.QDReader:id/tvBookName"))) {
                    chosen = item;
                    break;
                }
            }
        }

        // 2. 备选：空书架场景下，点击“猜你喜欢”或页面中可见的书名（排除“读过”/“收回”文件夹）
        if (!chosen) {
            let names = id("com.qidian.QDReader:id/tvBookName").find();
            for (let i = 0; i < names.length; i++) {
                let n = names[i];
                let t = n.text() || "";
                let b = n.bounds();
                if (t && t !== "读过" && t !== "收回" && b.top >= 340 && b.bottom <= screen_height - 200) {
                    chosen = n;
                    break;
                }
            }
        }

        if (chosen) {
            let nameNode = chosen.findOne ? chosen.findOne(id("com.qidian.QDReader:id/tvBookName")) : null;
            let bookTitle = nameNode ? nameNode.text() : (chosen.text() || "书籍");
            console.log(`点击书籍：「${bookTitle}」`);
            clickElementCenter(chosen, true);
            sleep(2500);
        } else {
            // 若当前页还没看到书，稍微下滑一下书架
            console.hide();
            swipe(screen_width * 0.5, screen_height * 0.72, screen_width * 0.5, screen_height * 0.32, 400);
            sleep(1200);
            console.show();
            continue;
        }

        // 检查是否已直接进入阅读器；如果进了书籍详情页，则点击“免费试读/立即阅读/开始阅读/继续阅读”
        for (let w = 0; w < 5; w++) {
            act = currentActivity() || "";
            if (act.indexOf("QDReaderActivity") !== -1) {
                return true;
            }
            let readBtn = textMatches(/^(免费试读|立即阅读|开始阅读|继续阅读|免费阅读)$/).findOnce();
            if (readBtn) {
                console.log(`在书籍详情页点击「${readBtn.text()}」`);
                clickElementCenter(readBtn, true);
                sleep(2000);
                continue;
            }
            sleep(1000);
        }
    }
    return (currentActivity() || "").indexOf("QDReaderActivity") !== -1;
}

// 退出阅读器页面（处理可能的“加入书架”提示弹窗）
function exitReaderPage() {
    for (let i = 0; i < 4; i++) {
        let act = currentActivity() || "";
        if (act.indexOf("QDReaderActivity") === -1) {
            return true;
        }
        back();
        sleep(1500);
        let cancelJoin = textMatches(/^(取消|暂不加入|不加入|以后再说)$/).findOnce();
        if (cancelJoin) {
            console.log(`关闭加入书架弹窗：点击「${cancelJoin.text()}」`);
            clickElementCenter(cancelJoin, true);
            sleep(1000);
        }
    }
    return true;
}

// 读取【限时】广告·加点左上角三阶段进度条的当前填充比例 [0..1]，未找到返回 -1
function getAdBonusProgressRatio() {
    try {
        let candidates = className("android.view.ViewGroup")
            .boundsInside(0, 80, Math.floor(screen_width * 0.65), Math.floor(screen_height * 0.25))
            .find();
        for (let i = 0; i < candidates.length; i++) {
            let track = candidates[i];
            let tb = track.bounds();
            let tw = tb.right - tb.left;
            let th = tb.bottom - tb.top;
            // 进度条轨道特征：细长横条 (如 [50,208,428,220], w≈378, h≈12)
            if (tw >= 200 && tw <= 550 && th >= 4 && th <= 28) {
                if (track.childCount() === 0) {
                    return 0;
                }
                if (track.childCount() === 1) {
                    let fill = track.child(0);
                    if (!fill) continue;
                    let fb = fill.bounds();
                    let fw = Math.max(0, fb.right - fb.left);
                    let fh = fb.bottom - fb.top;
                    if (fw === 0 || (Math.abs(fb.top - tb.top) <= 6 && Math.abs(fb.bottom - tb.bottom) <= 6 && fh >= 4 && fw <= tw + 4)) {
                        return Math.min(1, fw / tw);
                    }
                }
            }
        }
    } catch (e) {}
    return -1;
}

// 检测并点击广告中途退出拦截弹窗中的“继续观看”（绝不点“放弃福利”）
function handleAdEarlyExitPopup() {
    // 1. 优先匹配文本按钮
    let txtBtn = text("继续观看").findOnce() || textContains("继续观看").findOnce() || text("继续看视频").findOnce();
    if (txtBtn) {
        console.log("检测到文本弹窗，点击“继续观看”");
        clickElementCenter(txtBtn, true);
        sleep(1200);
        return true;
    }

    // 2. 匹配腾讯优量汇/广点通自定义绘制弹窗（无文本节点，D10 居中卡片含上下两个圆角按钮）
    try {
        let dialogs = className("android.view.ViewGroup")
            .boundsInside(Math.floor(screen_width * 0.12), Math.floor(screen_height * 0.20), Math.floor(screen_width * 0.88), Math.floor(screen_height * 0.80))
            .find();
        for (let i = 0; i < dialogs.length; i++) {
            let dlg = dialogs[i];
            let db = dlg.bounds();
            let dw = db.right - db.left;
            let dh = db.bottom - db.top;
            if (dw < screen_width * 0.35 || dw > screen_width * 0.75 || dh < screen_height * 0.22 || dh > screen_height * 0.50) {
                continue;
            }
            if (dlg.childCount() < 5) continue;
            // 在弹窗下半部分找两个宽度占弹窗70%以上的上下排列按钮（上方=继续观看，下方=放弃福利）
            let actionBtns = [];
            for (let c = 0; c < dlg.childCount(); c++) {
                let ch = dlg.child(c);
                if (!ch) continue;
                let cb = ch.bounds();
                let cw = cb.right - cb.left;
                let chH = cb.bottom - cb.top;
                if (cw >= dw * 0.70 && chH >= 55 && chH <= 160 && cb.top >= db.top + dh * 0.50) {
                    actionBtns.push(ch);
                }
            }
            if (actionBtns.length >= 2) {
                actionBtns.sort(function (a, b) {
                    return a.bounds().top - b.bounds().top;
                });
                let continueBtn = actionBtns[0]; // 上方红色按钮 = 继续观看
                console.log("检测到自定义退出挽留弹窗，点击上方“继续观看”按钮");
                clickElementCenter(continueBtn, true);
                sleep(1200);
                return true;
            }
        }
    } catch (e) {}
    return false;
}

// 判断当前是否位于广告跳转后的应用内落地页（如“淘宝精选”WebView）
function isOnAdLandingPage() {
    if (textContains("继续浏览").findOnce() || textContains("可获得奖励").findOnce() || textContains("恭喜已获得奖励").findOnce()) {
        return true;
    }
    if (text("打开淘宝App").findOnce() || text("淘宝精选").findOnce() || text("淘宝热卖").findOnce()) {
        if (!desc("点击退出关闭视频").findOnce()) {
            return true;
        }
    }
    // 既不在福利中心，也不在视频广告页（无退出关闭视频按钮），但在起点包内且是广告落地页 Activity / WebView
    if (currentPackage() === QIDIAN_PKG && !isInWelfareCenter() && !desc("点击退出关闭视频").findOnce()) {
        let act = currentActivity() || "";
        if (act.indexOf("ADActivity") !== -1 && act.indexOf("Rewardvideo") === -1) {
            return true;
        }
        if (act.indexOf("Rewardvideo") === -1 && (className("android.webkit.WebView").findOnce() || textContains("无法打开网页").findOnce())) {
            return true;
        }
    }
    return false;
}

// 在应用内广告落地页等待浏览倒计时完成，并返回广告流
// 返回值: "REWARDED" | "NO_TIMER" | "RETURNED"
function waitAdLandingPageAndBack() {
    console.log("已进入广告落地页，开始监测浏览倒计时...");
    let sawTimer = false;
    let result = "RETURNED";
    for (let sec = 0; sec < 24; sec++) {
        if (isInWelfareCenter() || desc("点击退出关闭视频").findOnce()) {
            console.log("已自动返回原页面");
            return "RETURNED";
        }
        if (currentPackage() !== QIDIAN_PKG) {
            console.log("落地页触发外跳其他应用，等待15秒后切回起点");
            sleep(15000);
            home();
            sleep(600);
            startApp("起点读书");
            sleep(2000);
            return "RETURNED";
        }
        if (textContains("恭喜已获得奖励").findOnce() || textContains("已获得奖励").findOnce() || textContains("奖励已发放").findOnce() || textContains("任务已完成").findOnce()) {
            console.log("落地页已显示“恭喜已获得奖励”，准备返回");
            result = "REWARDED";
            sleep(800);
            break;
        }
        let browsing = textContains("继续浏览").findOnce() || textContains("可获得奖励").findOnce();
        if (browsing) {
            sawTimer = true;
        }
        // 如果连续 5 秒都没有出现任何倒计时/奖励条，说明当前广告可能已完成待上滑或不是跳转计任务
        if (sec >= 5 && !sawTimer && !textMatches(/.*\d+\s*秒.*/).findOnce()) {
            console.log("落地页5秒内未检测到浏览倒计时条，立即返回广告页");
            result = "NO_TIMER";
            break;
        }
        if (sec >= 16 && !browsing && !textMatches(/.*\d+\s*秒.*/).findOnce()) {
            console.log("落地页浏览满16秒且无倒计时提示，准备返回");
            result = sawTimer ? "REWARDED" : "NO_TIMER";
            break;
        }
        // 每 4 秒轻微滑动一下，避免部分落地页不滑动暂停计时
        if (sec > 0 && sec % 4 === 0 && !textContains("无法打开网页").findOnce()) {
            console.hide();
            swipe(screen_width * 0.5, screen_height * 0.65, screen_width * 0.5, screen_height * 0.50, 350);
            console.show();
        }
        sleep(1000);
    }

    // 退出落地页，返回广告播放流（优先点左上角 X 关闭按钮，避免多级重定向 back 不回去）
    for (let retry = 0; retry < 4; retry++) {
        if (isInWelfareCenter() || desc("点击退出关闭视频").findOnce()) {
            break;
        }
        if (retry === 0) {
            // 淘宝精选/内置浏览器左上角 X 通常在 [72,53,152,133] 附近
            let closeImg = className("android.widget.ImageView").clickable(true).boundsInside(50, 35, 220, 165).findOnce();
            if (closeImg) {
                console.log("点击落地页左上角关闭按钮返回广告页");
                clickElementCenter(closeImg, true);
            } else {
                back();
            }
        } else {
            back();
        }
        sleep(1500);
    }
    return result;
}

// 在【限时】广告·加点 Hippy 广告流中执行快速上滑（起点必须在底部卡片 y=1488 上方，速度需够快 <=160ms）
function swipeNextAdBonus() {
    console.hide();
    sleep(300);
    let x1 = Math.floor(screen_width * 0.46) + random(-20, 20);
    let x2 = x1 + random(10, 35);
    let y1 = Math.floor(screen_height * 0.68); // 约 1305，避开底部卡片 [1488..1848]
    let y2 = Math.floor(screen_height * 0.24); // 约 460
    swipe(x1, y1, x2, y2, 140);
    sleep(2200);
    console.show();
}

// 点击广告页 CTA 按钮（如底部“立即抢购”/“查看详情”卡片）触发跳转或交互计时
function clickAdBonusCta() {
    console.hide();
    sleep(300);
    let clicked = false;

    // 1. 文本 CTA 按钮
    let txtCta = textMatches(/^(查看详情|立即抢购|立即查看|去看看|立即体验|点击查看|了解详情|立即下载)$/).findOnce();
    if (txtCta) {
        console.show();
        console.log(`点击广告文本按钮：「${txtCta.text()}」`);
        clickElementCenter(txtCta, true);
        return true;
    }

    // 2. 广点通底部白色卡片红色长按钮（如 b=[47,1728,1032,1824]）
    try {
        let bottomBars = className("android.view.ViewGroup")
            .boundsInside(0, Math.floor(screen_height * 0.84), screen_width, Math.floor(screen_height * 0.98))
            .find();
        for (let i = bottomBars.length - 1; i >= 0; i--) {
            let b = bottomBars[i].bounds();
            let w = b.right - b.left;
            let h = b.bottom - b.top;
            if (w >= screen_width * 0.65 && h >= 65 && h <= 140) {
                click(random(b.centerX() - 10, b.centerX() + 10), random(b.centerY() - 5, b.centerY() + 5));
                clicked = true;
                break;
            }
        }
    } catch (e) {}

    // 3. 备选：广告中部蓝色按钮（如 b=[346,1585,734,1665]）
    if (!clicked) {
        try {
            let midBtns = className("android.view.ViewGroup")
                .boundsInside(Math.floor(screen_width * 0.2), Math.floor(screen_height * 0.76), Math.floor(screen_width * 0.8), Math.floor(screen_height * 0.90))
                .find();
            for (let i = midBtns.length - 1; i >= 0; i--) {
                let b = midBtns[i].bounds();
                let w = b.right - b.left;
                let h = b.bottom - b.top;
                if (w >= screen_width * 0.25 && h >= 55 && h <= 120) {
                    click(random(b.centerX() - 10, b.centerX() + 10), random(b.centerY() - 5, b.centerY() + 5));
                    clicked = true;
                    break;
                }
            }
        } catch (e) {}
    }

    // 4. 兜底点击底部按钮常规坐标
    if (!clicked) {
        click(Math.floor(screen_width * 0.5), Math.floor(screen_height * 0.92));
    }
    sleep(500);
    console.show();
    return true;
}

// 点击【限时】广告·加点右上角关闭按钮
function clickAdBonusCloseBtn() {
    let closeBtn = desc("点击退出关闭视频").findOnce()
        || descContains("关闭").boundsInside(Math.floor(screen_width * 0.7), 0, screen_width, Math.floor(screen_height * 0.25)).findOnce()
        || text("跳过").findOnce()
        || text("关闭").findOnce();
    if (closeBtn) {
        console.log("点击广告右上角关闭按钮");
        clickElementCenter(closeBtn, true);
        return true;
    }
    clickElementClose();
    return false;
}

// 将三阶段进度比例映射为已完成阶段数：0 (<32%), 1 (32%~65%), 2 (65%~96%), 3 (>=96%)，未知返回 -1
function getAdBonusStage(ratio) {
    if (ratio < 0) return -1;
    if (ratio >= 0.96) return 3;
    if (ratio >= 0.65) return 2;
    if (ratio >= 0.32) return 1;
    return 0;
}

// 核心状态机：处理【限时】广告·加点连续 3 个广告任务（兼容自动播放平滑涨进度与点击跳转型广告）
function handleAdBonusFeed() {
    console.log("进入【限时】广告·加点连续广告状态机");
    let lastStage = -1;
    let sameStageAttempts = 0;
    const maxSteps = 20;

    for (let step = 1; step <= maxSteps; step++) {
        // 1. 弹窗/返回福利中心检测
        closeZdlPopup();
        if (isInWelfareCenter()) {
            console.log("已回到福利中心，结束本轮广告·加点处理");
            return "DONE";
        }
        if (text("手机号绑定").findOnce()) {
            console.log("提示手机号绑定，停止");
            return "STOP";
        }
        if (textContains("领奖上限").findOnce() || textEndsWith("完成拼图").findOnce()) {
            console.log("检测到领奖上限或验证码，停止");
            return "STOP";
        }

        // 2. 外跳其他 App 检测（如淘宝/浏览器/应用商店）
        let pkg = currentPackage();
        if (pkg && pkg !== QIDIAN_PKG && pkg !== "com.hamibot.hamibot") {
            console.log(`检测到跳转到外部应用(${pkg})，等待${ad_time + 1}秒后切回起点读书`);
            sleep((ad_time + 1) * 1000);
            home();
            sleep(600);
            startApp("起点读书");
            sleep(2500);
            continue;
        }

        // 3. 提前退出挽留弹窗检测（“现在退出就没有奖励哦” -> 点击“继续观看”）
        if (handleAdEarlyExitPopup()) {
            continue;
        }

        // 4. 应用内广告落地页检测（如“淘宝精选”继续浏览X秒）
        if (isOnAdLandingPage()) {
            let landingRes = waitAdLandingPageAndBack();
            sleep(1200);
            if (landingRes === "NO_TIMER") {
                sameStageAttempts++;
                console.log("落地页无倒计时条，尝试快速上滑切至下一广告");
                swipeNextAdBonus();
            }
            continue;
        }

        // 5. 处于广告流播放页：读取三阶段进度条与阶段里程碑 (0/1/2/3)
        let curRatio = getAdBonusProgressRatio();
        let curStage = getAdBonusStage(curRatio);
        console.log(`[步骤${step}] 进度: ${curRatio >= 0 ? (curRatio * 100).toFixed(1) + "%" : "未知"} (阶段 ${curStage}/3, 上次阶段 ${lastStage})`);

        // 5a. 全部 3 个任务已完成（阶段 3，进度 >= 96%） -> 点击关闭返回福利中心
        if (curStage >= 3) {
            console.log("3个广告任务进度已满(100%)，点击关闭退出广告");
            clickAdBonusCloseBtn();
            sleep(2500);
            if (handleAdEarlyExitPopup()) {
                console.log("退出被拦截，继续等待5秒后重试");
                sleep(5000);
                continue;
            }
            closeZdlPopup();
            if (isInWelfareCenter()) {
                return "DONE";
            }
            continue;
        }

        // 5b. 刚跨过一个完整子任务里程碑（0->1 或 1->2） -> 快速上滑切换下一个广告
        if (lastStage >= 0 && curStage > lastStage) {
            console.log(`子任务阶段前进(${lastStage}/3 -> ${curStage}/3)，快速上滑切换下一个广告任务`);
            lastStage = curStage;
            sameStageAttempts = 0;
            swipeNextAdBonus();
            continue;
        }

        if (lastStage < 0 && curStage >= 0) {
            lastStage = curStage;
        }

        // 5c. 检测当前广告是“自动播放平滑涨进度”还是“需点击后看15秒”
        // 先静待 2.5 秒观察进度条是否自动前进（自动播放型视频会平滑涨进度，如 66.7% -> 73.5%）
        let rBeforeWait = curRatio;
        sleep(2500);
        let rAfterWait = getAdBonusProgressRatio();
        let sAfterWait = getAdBonusStage(rAfterWait);
        if (sAfterWait >= 3 || (lastStage >= 0 && sAfterWait > lastStage)) {
            continue;
        }

        let isAutoPlaying = (rBeforeWait >= 0 && rAfterWait > rBeforeWait + 0.015);
        if (isAutoPlaying) {
            console.log(`检测到自动播放型广告(${(rBeforeWait * 100).toFixed(1)}% -> ${(rAfterWait * 100).toFixed(1)}%)，原地等待至本阶段完成...`);
            for (let s = 0; s < ad_time + 3; s++) {
                sleep(1000);
                if (isInWelfareCenter()) return "DONE";
                if (handleAdEarlyExitPopup()) continue;
                let rNow = getAdBonusProgressRatio();
                let sNow = getAdBonusStage(rNow);
                if (sNow >= 3 || (lastStage >= 0 && sNow > lastStage)) {
                    console.log(`自动播放广告阶段完成，当前进度 ${(rNow * 100).toFixed(1)}% (阶段 ${sNow}/3)`);
                    break;
                }
            }
            continue;
        }

        // 进度条静止 -> 说明是“点击后看15秒”跳转型广告（或需交互触发）
        if (sameStageAttempts !== 1) {
            console.log("进度条静止，尝试点击广告按钮触发任务计时/跳转...");
            clickAdBonusCta();
            sleep(2500);

            // 检查点击后是否发生了页面跳转
            pkg = currentPackage();
            if (pkg && pkg !== QIDIAN_PKG && pkg !== "com.hamibot.hamibot") {
                console.log(`点击后跳转至外部应用(${pkg})，等待${ad_time + 1}秒后返回`);
                sleep((ad_time + 1) * 1000);
                home();
                sleep(600);
                startApp("起点读书");
                sleep(2500);
                let sAfterJump = getAdBonusStage(getAdBonusProgressRatio());
                if (sAfterJump >= 0 && lastStage >= 0 && sAfterJump <= lastStage) {
                    sameStageAttempts++;
                }
                continue;
            }
            if (isOnAdLandingPage()) {
                let landingRes = waitAdLandingPageAndBack();
                sleep(1200);
                if (landingRes === "NO_TIMER") {
                    sameStageAttempts++;
                    console.log(`落地页无倒计时条(第${sameStageAttempts}次)，尝试快速上滑切至下一广告`);
                    swipeNextAdBonus();
                } else {
                    let sAfterLanding = getAdBonusStage(getAdBonusProgressRatio());
                    if (sAfterLanding >= 0 && lastStage >= 0 && sAfterLanding <= lastStage) {
                        sameStageAttempts++;
                    }
                }
                continue;
            }
            if (isInWelfareCenter()) {
                return "DONE";
            }
        } else {
            console.log("上一次外跳后阶段未前进，本次不跳转，直接在当前广告页静待倒计时...");
        }

        // 未发生跳转 -> 原地等待广告倒计时（最多 16 秒，每秒监测是否跨过阶段里程碑）
        console.log(`当前页等待广告倒计时(${ad_time + 1}秒)...`);
        let progressed = false;
        for (let s = 0; s < ad_time + 1; s++) {
            sleep(1000);
            if (isInWelfareCenter()) return "DONE";
            if (handleAdEarlyExitPopup()) continue;
            if (isOnAdLandingPage()) {
                waitAdLandingPageAndBack();
                progressed = true;
                break;
            }
            if (currentPackage() !== QIDIAN_PKG && currentPackage() !== "com.hamibot.hamibot") {
                sleep(15000);
                home();
                sleep(600);
                startApp("起点读书");
                sleep(2000);
                progressed = true;
                break;
            }
            if (s % 2 === 1) {
                let r = getAdBonusProgressRatio();
                let st = getAdBonusStage(r);
                if (st >= 3 || (lastStage >= 0 && st > lastStage)) {
                    console.log(`检测到广告倒计时完成，进度更新为 ${(r * 100).toFixed(1)}% (阶段 ${st}/3)`);
                    progressed = true;
                    break;
                }
            }
        }
        if (progressed) {
            continue;
        }

        // 等待结束后若没有三段进度条（说明是普通单广告），直接尝试关闭
        let afterRatio = getAdBonusProgressRatio();
        let afterStage = getAdBonusStage(afterRatio);
        if (afterStage < 0) {
            clickAdBonusCloseBtn();
            sleep(2000);
            if (handleAdEarlyExitPopup()) {
                console.log("单广告尚未完成，点击继续观看后再等10秒");
                sleep(10000);
            }
            continue;
        }

        // 如果阶段仍未前进，尝试点击画面中部或上滑脱困
        if (afterStage <= lastStage) {
            sameStageAttempts++;
            console.log(`阶段尚未前进(第${sameStageAttempts}次)，尝试点击广告主图或上滑恢复`);
            if (sameStageAttempts === 1) {
                console.hide();
                click(Math.floor(screen_width * 0.5), Math.floor(screen_height * 0.42));
                sleep(2000);
                console.show();
            } else if (sameStageAttempts === 2) {
                swipeNextAdBonus();
            } else {
                clickAdBonusCloseBtn();
                sleep(2000);
                if (!handleAdEarlyExitPopup() && isInWelfareCenter()) {
                    return "DONE";
                }
                sameStageAttempts = 0;
            }
        }
    }

    // 兜底退出
    clickAdBonusCloseBtn();
    sleep(1500);
    return "TIMEOUT";
}

// =====================================================================
// 新增模块 2：当日玩游戏10分钟任务
// =====================================================================

function executePlayGameTask() {
    console.log("=====================");
    console.log("开始检查「当日玩游戏10分钟」任务");
    if (!ensureInWelfareCenter()) {
        console.log("无法返回福利中心，跳过玩游戏任务");
        return;
    }

    for (let attempt = 1; attempt <= 2; attempt++) {
        closeZdlPopup();
        let info = findTaskRowInfo("当日玩游戏10分钟", "task_row_T2023060901");
        if (!info || !info.btnNode) {
            console.log("未找到「当日玩游戏10分钟」任务，跳过");
            break;
        }
        console.log(`当日玩游戏10分钟 [第${attempt}次检查] 按钮:「${info.btnText}」 说明:「${info.subtitle}」`);

        if (info.btnText === "已领取") {
            console.log("「当日玩游戏10分钟」任务已领取，完成！");
            break;
        }
        if (info.btnText === "领取奖励" || info.btnText === "领奖励" || info.btnText === "领取") {
            console.log(`点击「${info.btnText}」领取玩游戏奖励`);
            clickElementCenter(info.btnNode, true);
            sleep(2000);
            closeZdlPopup();
            continue;
        }
        if (info.btnText === "去完成") {
            // 解析剩余需要玩的分钟数（例如“再玩8分钟可获得” -> 8，解析不到则按 10 分钟算）
            let remainMin = 10;
            let m = info.subtitle.match(/再玩\s*(\d+)\s*分钟/);
            if (m && m[1]) {
                let parsed = parseInt(m[1], 10);
                if (!isNaN(parsed) && parsed > 0 && parsed <= 15) {
                    remainMin = parsed;
                }
            }
            // 多等 1 分钟作为安全余量（10分钟任务默认等11分钟）
            let waitMinutes = remainMin + 1;
            console.log(`检测到还需游玩约 ${remainMin} 分钟，计划在游戏内挂机 ${waitMinutes} 分钟`);

            // 点击去完成进入游戏中心
            clickElementCenter(info.btnNode, true);
            sleep(3500);

            if (!enterGameFromGameCenter()) {
                console.log("未能成功从游戏中心进入游戏，尝试返回福利中心");
                ensureInWelfareCenter();
                break;
            }

            // 在游戏界面挂机等待
            waitInGameMinutes(waitMinutes);

            // 退出游戏并回到福利中心领取奖励
            exitGameToWelfareCenter();
            sleep(2500);
            continue;
        }
        console.log(`未知按钮状态「${info.btnText}」，跳过`);
        break;
    }
    console.log("=====================");
}

// 在游戏中心滚动查找“本周热门”并点击其下方的“在线玩”进入游戏界面
function enterGameFromGameCenter() {
    console.log("等待进入游戏中心...");
    let enteredCenter = false;
    for (let i = 0; i < 8; i++) {
        if (text("游戏中心").findOnce() || text("本周热门").findOnce() || text("精选大作").findOnce()) {
            enteredCenter = true;
            break;
        }
        sleep(1000);
    }
    if (!enteredCenter) {
        console.log("未检测到游戏中心页面");
        return false;
    }
    console.log("已进入游戏中心，查找「本周热门」下的游戏...");

    // 滚动使“本周热门”出现在屏幕中上部，确保下方“在线玩”按钮完全可见且不与底部导航栏重叠
    console.hide();
    sleep(300);
    for (let s = 0; s < 5; s++) {
        let hotTitle = text("本周热门").findOnce();
        if (hotTitle) {
            let hb = hotTitle.bounds();
            if (hb.top >= 180 && hb.top <= screen_height * 0.55) {
                break;
            }
        }
        swipe(screen_width * 0.5, screen_height * 0.72, screen_width * 0.5, screen_height * 0.30, 450);
        sleep(1000);
    }
    console.show();

    // 查找“本周热门”下方的“在线玩”按钮（排除底部导航栏 y > screen_height - 220）
    let hotTitle = text("本周热门").findOnce();
    let minY = hotTitle ? hotTitle.bounds().bottom : 250;
    let maxY = screen_height - 220;

    let playBtns = [];
    let descBtns = desc("在线玩").find();
    for (let i = 0; i < descBtns.length; i++) {
        let b = descBtns[i].bounds();
        if (b.left >= 0 && b.right <= screen_width && b.top >= minY && b.bottom <= maxY && b.bottom > b.top) {
            playBtns.push(descBtns[i]);
        }
    }
    if (playBtns.length === 0) {
        let txtBtns = text("在线玩").find();
        for (let i = 0; i < txtBtns.length; i++) {
            let b = txtBtns[i].bounds();
            if (b.left >= 0 && b.right <= screen_width && b.top >= minY && b.bottom <= maxY && b.bottom > b.top) {
                playBtns.push(txtBtns[i]);
            }
        }
    }

    if (playBtns.length === 0) {
        console.log("未找到可见的「在线玩」按钮，尝试点击本周热门下方首个游戏图标");
        if (hotTitle) {
            console.hide();
            click(Math.floor(screen_width * 0.16), Math.min(maxY - 60, hotTitle.bounds().bottom + 150));
            sleep(1000);
            console.show();
        } else {
            return false;
        }
    } else {
        // 按从上到下、从左到右排序，优先点“本周热门”第一行左侧游戏
        playBtns.sort(function (a, b) {
            let dy = a.bounds().top - b.bounds().top;
            if (Math.abs(dy) > 80) return dy;
            return a.bounds().left - b.bounds().left;
        });
        for (let idx = 0; idx < Math.min(3, playBtns.length); idx++) {
            console.log(`点击「在线玩」按钮(候选${idx + 1})`);
            clickElementCenter(playBtns[idx], true);
            // 等待进入 GameBrowserActivity 或离开游戏中心
            for (let w = 0; w < 8; w++) {
                sleep(1000);
                let act = currentActivity() || "";
                if (act.indexOf("GameBrowserActivity") !== -1 || !text("游戏中心").findOnce()) {
                    console.log(`成功进入游戏界面 (Activity: ${act})`);
                    return true;
                }
            }
        }
    }

    let finalAct = currentActivity() || "";
    if (finalAct.indexOf("GameBrowserActivity") !== -1 || !text("游戏中心").findOnce()) {
        console.log(`已进入游戏界面 (Activity: ${finalAct})`);
        return true;
    }
    return false;
}

// 在游戏界面挂机等待指定分钟数
function waitInGameMinutes(waitMinutes) {
    let totalSeconds = Math.ceil(waitMinutes * 60);
    console.log(`开始游戏挂机计时：共 ${waitMinutes} 分钟 (${totalSeconds} 秒)`);
    let startMs = Date.now();
    let endMs = startMs + totalSeconds * 1000;
    let lastLogMin = -1;

    while (Date.now() < endMs) {
        let remainSec = Math.max(0, Math.ceil((endMs - Date.now()) / 1000));
        let remainMin = Math.ceil(remainSec / 60);
        if (remainMin !== lastLogMin) {
            console.log(`玩游戏任务挂机中... 约剩余 ${remainMin} 分钟 (${remainSec}秒)`);
            lastLogMin = remainMin;
        }
        // 确保起点读书始终在前台
        let pkg = currentPackage();
        if (pkg && pkg !== QIDIAN_PKG && pkg !== "com.hamibot.hamibot") {
            console.log(`检测到离开起点(${pkg})，重新切回起点读书`);
            startApp("起点读书");
        }
        // 保持屏幕不息屏
        device.keepScreenOn(60 * 1000 * 15);
        sleep(Math.min(15000, Math.max(1000, endMs - Date.now())));
    }
    console.log("游戏挂机计时结束，准备退出游戏返回福利中心");
}

// 从游戏界面退出并返回福利中心
function exitGameToWelfareCenter() {
    for (let i = 0; i < 6; i++) {
        if (isInWelfareCenter()) {
            console.log("已成功返回福利中心");
            return true;
        }
        if (currentPackage() !== QIDIAN_PKG) {
            startApp("起点读书");
            sleep(2000);
            continue;
        }
        // 处理可能出现的“确定退出游戏”弹窗
        let confirmExit = textMatches(/^(确定退出|确认退出|退出游戏|离开|确定)$/).findOnce();
        if (confirmExit) {
            console.log(`点击退出确认按钮：「${confirmExit.text()}」`);
            clickElementCenter(confirmExit, true);
            sleep(1500);
            continue;
        }
        let act = currentActivity() || "";
        if (act.indexOf("GameBrowserActivity") !== -1) {
            console.log("在游戏界面执行返回退出...");
            back();
            sleep(2000);
            continue;
        }
        let backBtn = id("com.qidian.QDReader:id/btnBack").findOnce();
        if (backBtn) {
            clickElementCenter(backBtn, true);
        } else {
            back();
        }
        sleep(2000);
    }
    return ensureInWelfareCenter();
}

// =====================================================================
// 原有函数区域（保持不变）
// =====================================================================

// 去完成按钮点击
function click_to_complete(text_name){
    let jl_task_btn = text("激励任务").findOne(1000);
    let xsfl = text("限时福利").findOnce();
    let max_bottom = (xsfl && xsfl.bounds().top > 100 && xsfl.bounds().top < screen_height) ? xsfl.bounds().top : screen_height;
    // 需要在激励任务的盒子范围内（且在“限时福利”上方）点击“去完成”
    if (jl_task_btn){
        let b = jl_task_btn.bounds();
        // 定义查找区域：x从0到screen_width，y从b.top-100到限时福利上方
        let jl_element = boundsInside(0, b.top - 100, screen_width, max_bottom).text(text_name).findOne(1000);
        if (jl_element){
            clickElementCenter(jl_element)
            return true;
        }
    };
    // 如果没找到的话仅在视频容器内兜底点击，避免误点限时福利
    let video_box = idMatches(/^video$/).findOnce();
    if (video_box) {
        let v_ele = video_box.findOne(text(text_name));
        if (v_ele) {
            clickElementCenter(v_ele);
            return true;
        }
    }
    return false;
};

// 滑动至目标并点击
function swipeTargetElement(text_name, is_click) {
    console.hide()
    let ele_btn = text(text_name).findOne(1000);
    if (!ele_btn) {
        console.show()
        console.log("未找到元素:", text_name);
        return;
    }
    let b = ele_btn.bounds();   // 用 bounds 代替 getCenterXy
    // print(`控件边界：top=${b.top}, bottom=${b.bottom}`);
    let swipe_distance = 300;
    let max_swipes = Math.ceil(screen_height / swipe_distance);
    let target_y_min = screen_height / 2 - 300;
    let target_y_max = screen_height / 2 + 300;
    let swipe_count = 0;
    // 判断条件改为用 bounds 的 top 和 bottom 是否在目标区域内
    while ((b.top < target_y_min || b.bottom > target_y_max) && swipe_count < max_swipes) {
        let swipe_y1, swipe_y2;
        if (b.top < 0) {
            // 控件在屏幕顶部外：手指向上滑（从中间往上方），让内容下移，拉出顶部控件
            swipe_y1 = screen_height / 2;
            swipe_y2 = swipe_y1 - swipe_distance;
        } else if (b.bottom > screen_height) {
            // 控件在屏幕底部外：手指向上滑（从中间往上方），让内容上移，拉出底部控件
            swipe_y1 = screen_height / 2;
            swipe_y2 = swipe_y1 - swipe_distance;
        } else {
            // 控件至少部分可见，但不在中间区域，轻微滑动调整
            if (b.top < target_y_min) {
                // 偏上，向下滑一点（手指从上往下）
                swipe_y1 = screen_height * 0.4;
                swipe_y2 = swipe_y1 + swipe_distance;
            } else {
                // 偏下，向上滑一点（手指从下往上）
                swipe_y1 = screen_height * 0.6;
                swipe_y2 = swipe_y1 - swipe_distance;
            }
        }
        console.log(`开始第${swipe_count+1}次滑动`);
        swipe(screen_width/2, swipe_y1, screen_width/2, swipe_y2, random(400, 1000));
        sleep(800);
        // 重新查找并读取新的 bounds
        ele_btn = text(text_name).findOne(1000);
        if (!ele_btn) break;
        b = ele_btn.bounds();
        swipe_count++;
    };
    if (is_click) {
        click_to_complete(text_name);
    }
    console.show()
}
// 获取随机坐标中心
function getCenterXy(element) {
    if (!element) {
        return null;
    };
    let bounds = element.bounds();
    return {center_x:bounds.centerX(), center_y:bounds.centerY()};
};
// 获取激励任务视频位置
function getJlVideoXy(){
    let js_video = getCenterXy(text("激励视频任务").findOne(3000));
    if (!js_video){
        // 如果没有找到，就全屏搜索
        return {y_top:0,y_bottom:screen_height};
    } else {
        // 定义一个Y轴的搜索范围，“激励视频任务”按钮Y轴位置上下200像素
        return {
                y_top:Math.max(0, js_video.center_y - 200),
                y_bottom:Math.min(screen_height, js_video.center_y + 200)
        };
    };
};
// 递归点击父元素函数
function clickElementLoop(element) {
    try {
        // 如果元素为空，直接返回false
        if (!element){return false;}
        // 尝试点击当前元素
        if (element.click()){return true;}
        // 获取父元素
        let parent_element = element.parent();
        // 如果没有父元素，尝试点击当前元素的中心
        if (!parent_element) {
            clickElementCenter(element);
            return false;
        }
        // 递归点击父元素
        return clickElementLoop(parent_element);
    } catch (e) {
        console.error("点击元素出错:", e);
        return false;
    }
};
// 点击元素坐标中心
function clickElementCenter(element,is_hide) {
    // 元素节点或者元素位置
    try {
        center = getCenterXy(element);
        if (!center) {return false;};
        // 隐藏点击,防止控制台遮挡了点击区域
        if (is_hide){
            console.hide();
            sleep(1000)
        } else {
            sleep(500)
        };
        let flag = false;
        if (center.center_x > 0 && center.center_y > 0){
            flag = click(random(center.center_x-2,center.center_x+2), random(center.center_y-2,center.center_y+2));
        };
      	sleep(500)
        console.show();
        return flag
    } catch (e) {
        console.error("点击坐标中心出错：", e);
        return false;
    }
};

// 点击元素关闭
function clickElementClose() {
    let try_count = 0;
    const max_try = 2;
    let close_flag = false;
    let btn_type = "";
    while (try_count < max_try && !close_flag) {
        console.log(`开始第${try_count + 1}次尝试获取关闭按钮`)
        // 右上角关闭按钮
        let close_btn_close = className("android.view.ViewGroup").boundsInside(screen_width * 2 / 3, 0, screen_width, screen_height / 4).find();
        if (close_btn_close && close_btn_close.length > 0) {
            // print("获取关闭按钮1");
            clickElementCenter(close_btn_close[close_btn_close.length - 1]);
            close_flag = true;
            btn_type = "右上角"
            break;
        };
        if (!close_flag) {
            // 内置广告左上角的关闭按钮
            let inside_close_btn = className("android.widget.ImageView").depth(6).drawingOrder(2).boundsInside(0, 0, screen_width / 2, screen_height / 3).findOne(1000);
            if (inside_close_btn) {
                close_flag = true;
                btn_type = "内置广告左上角";
                clickElementCenter(inside_close_btn);
                break;
            }
        };
        if (text("激励任务").findOne(1000)){
            return;
        };
        // 等待一段时间让页面有机会刷新
        sleep(1000);
        try_count++;
    };
    if (!close_flag) {
        console.log(`尝试${max_try}次后仍未找到关闭按钮`);
    } else {
        console.log(`退出按钮位置：${btn_type}`);
    }
}
// 视频关闭退出
function closeWatchAd(){
    // 先回到桌面,可以有效关闭因系统阻挡跳转广告（双应用、允许跳转等）
    home();
    sleep(1000);
  	startApp("起点读书");
    sleep(1000);
  	// 返回尝试关闭
  	back();
    let try_count = 0;
    while (try_count < 2) {
        // 查找"知道了"按钮
        let close_btn_zdl = text("知道了").findOne(1000);
        if (close_btn_zdl) {
            // 找到了"知道了"按钮，点击它
            clickElementCenter(close_btn_zdl);
            // 找到了就直接退出循环
            return;
        } else {
            // 没找到"知道了"按钮，说明还在视频里面则尝试点击退出
            try_count++;
            clickElementClose();
        };
        if (text("激励任务").findOne(1000)){
            return;
        };
    }
};
// 判断是否有数字键盘检测
function isPwdKeyboardVisible() {
    for (let i = 0; i < 10; i++) {
        if (!(desc(i).findOne(500) || text(i).findOne(500))){
            return false; // 如果任何一个数字的元素不存在，则返回false
        };
    };
    return true; // 所有数字的元素都存在
};
// 判断是否有数字键盘检测
function clickElementScreenPwd(selector) {
    let element = desc(selector).findOne(500);
    if (element) {
        element.click();
    } else {
        element = text(selector).findOne(500);
        if (element) {
            element.click();
        };
    }
};
// 唤醒并解锁手机
function unlockScreen(){
    //判断屏幕锁定，解锁屏幕（数字密码）
    try {
        device.wakeUpIfNeeded(); //唤醒设备
        sleep(1000); // 等待屏幕亮起
        //  检查是否锁屏再进行密码验证
        if (isActuallyLocked()){
            gesture(1000, [screen_width / 2, screen_height * 2 / 3], [screen_width / 2, 100]); // 向上滑动进入解锁页面或者解锁手机
            sleep(1000);
            if (unlock_pwd.length > 0 && isPwdKeyboardVisible()){
                let pwd_list = unlock_pwd.split("");
                pwd_list.forEach(pwd => {
                    clickElementScreenPwd(pwd);
                    sleep(500);
                });
            };
            sleep(1000);
        };
        // 重置回到桌面
        home();
        sleep(1000);
        if (isActuallyLocked()){
            return false;
        } else {
            return true;
        };
    } catch(e){
        console.log("解锁出现屏幕异常")
        return false;
    };
};
// 获取屏幕宽度
function getDeviceWidth() {
    let width = device.width;
    if (width === 0) {
        try {
            // 尝试使用其他方式获取宽度
            width = context.getResources().getDisplayMetrics().widthPixels;
            // 只有当获取到的宽度大于默认宽度时，才使用这个值
            width = width > default_width ? width : default_width;
        } catch (e) {
            // 如果发生异常，返回默认宽度
            width = default_width;
        };
    }
    return width;
};
// 获取屏幕高度
function getDeviceHeight() {
    let height = device.height;
    if (height === 0) {
        try {
            // 尝试使用其他方式获取高度
            height = context.getResources().getDisplayMetrics().heightPixels;
            // 只有当获取到的宽度大于默认高度时，才使用这个值
            height = height > default_height ? height : default_height;
        } catch (e) {
            // 如果发生异常，返回默认高度
            height = default_height;
        };
    }
    return height;
};

// 屏幕是否为锁定状态
function isDeviceLocked() {
    importClass(android.app.KeyguardManager)
    importClass(android.content.Context)
    let sp = context.getSystemService(Context.KEYGUARD_SERVICE)
    return sp.isKeyguardLocked()
};
function isScreenOff() {
    importClass(android.os.PowerManager)
    let pm = context.getSystemService(Context.POWER_SERVICE)
    return !pm.isInteractive()
};
// 综合判断方案
function isActuallyLocked() {
    return isDeviceLocked() || isScreenOff()
};

/*** hamibot 配置
[
  {
    "name": "select_tasks",
    "type": "checkbox",
    "label": "任务选择",
    "options": {
      "task_video_a": "激励视频任务",
      "task_video_all": "所有视频任务"
    },
    "help": "选择需要执行的任务"
  },
  {
    "name": "unlock_pwd",
    "type": "text",
    "label": "锁屏密码",
    "help": "向上滑动解锁,可为空"
  }
]
***/
