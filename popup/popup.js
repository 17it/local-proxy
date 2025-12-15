let proxyRules = []
let isEnabled = true

// 初始化
document.addEventListener("DOMContentLoaded", async () => {
  proxyRules = loadData('hosts') || []
  isEnabled = loadData('enable') || false

  updateUI()
  renderRules()
  setProxy()

  // 绑定事件
  document.getElementById("toggleSwitch").addEventListener("click", toggleProxy)
  document.getElementById("btnAdd").addEventListener("click", addRule)
  document.getElementById("btnSave").addEventListener("click", saveConfig)
})

// 保存数据
function saveData(name, value) {
  localStorage[name] = JSON.stringify(value)
}

// 加载数据
function loadData(name) {
  var s = localStorage[name]

  if (s) {
    try {
      return JSON.parse(s)
    } catch (e) {}
  }

  return false
}

// 更新UI
function updateUI() {
  const toggleSwitch = document.getElementById("toggleSwitch")

  if (isEnabled) {
    toggleSwitch.classList.add("active")
  } else {
    toggleSwitch.classList.remove("active")
  }
}

// 切换代理状态
function toggleProxy() {
  isEnabled = !isEnabled
  saveData('enable', isEnabled)

  updateUI()
  setProxy()
}

// 渲染规则列表
function renderRules() {
  const ruleList = document.getElementById("ruleList")
  ruleList.innerHTML = ""

  proxyRules.forEach((rule, index) => {
    const ruleItem = document.createElement("div")
    ruleItem.className = "rule-item"
    ruleItem.innerHTML = `
      <input type="text" class="domain" placeholder="域名 (如: api.example.com)" value="${rule.domain}" data-index="${index}">
      <input type="number" class="port" placeholder="端口" value="${rule.port}" data-index="${index}" min="1" max="65535">
      <button class="btn-remove" data-index="${index}">删除</button>
    `
    ruleList.appendChild(ruleItem)
  })

  // 绑定删除按钮事件
  document.querySelectorAll(".btn-remove").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const index = Number.parseInt(e.target.dataset.index)
      removeRule(index)
    })
  })

  // 绑定输入框变化事件
  document.querySelectorAll(".rule-item input").forEach((input) => {
    input.addEventListener("input", (e) => {
      const index = Number.parseInt(e.target.dataset.index)
      if (e.target.classList.contains("domain")) {
        proxyRules[index].domain = e.target.value
      } else if (e.target.classList.contains("port")) {
        proxyRules[index].port = Number.parseInt(e.target.value) || 8080
      }
    })
  })
}

// 添加规则
function addRule() {
  proxyRules.push({ domain: "", port: 8080 })

  renderRules()
}

// 删除规则
function removeRule(index) {
  proxyRules.splice(index, 1)

  renderRules()
}

// 保存配置
function saveConfig() {
  const validRules = proxyRules.filter((rule) => rule.domain.trim() !== "")

  if (validRules.length === 0) {
    showStatus("请至少添加一条有效规则", "error")
    return
  }

  saveData('enable', isEnabled)
  saveData('hosts', validRules)
  setProxy()

  showStatus("配置已保存并生效！", "success")
}

function setProxy() {
  if (!isEnabled) {
    chrome.proxy.settings.set({
      value: {
        mode: 'direct'
      },
      scope: 'regular'
    })
    return
  }

  let script = ''
  for(var i = 0; i < proxyRules.length; i++){
    var info = proxyRules[i]

    script += (i > 0 ? 'else' : '') + ' if(host === "' + info.domain + '") {'
    script += 'return "PROXY 127.0.0.1:' + info.port + '"; }'
  }

  chrome.proxy.settings.set({
    value: {
      mode: "pac_script",
      pacScript: {
        data: `function FindProxyForURL(url, host) {`
          + script +
          `else {
          return "DIRECT";
        }
      }`
      }
    },
    scope: "regular"
  }, () => { console.log("代理设置完成") });
}

// 显示状态消息
function showStatus(message, type) {
  const status = document.getElementById("status")
  status.textContent = message
  status.className = `status ${type} show`

  setTimeout(() => {
    status.classList.remove("show")
  }, 3000)
}
