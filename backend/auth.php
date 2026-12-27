<?php
declare(strict_types=1);
function start_auth(): void {
    ini_set('session.use_strict_mode','1');
    ini_set('session.use_only_cookies','1');
    session_name('saddargo_session');
    $secure=isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
    session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>$secure,'httponly'=>true,'samesite'=>'Strict']);
    session_start();
}
function profile(array $r):array {
    return ['id'=>(int)$r['id'],'name'=>$r['display_name'],'email'=>$r['email'],'phone'=>$r['phone'],'area'=>$r['area'],'role'=>$r['role']];
}
function find_account(PDO $pdo,int $id):?array {
    $s=$pdo->prepare('SELECT id,role,display_name,email,phone,area FROM demo_users WHERE id=? AND password_hash IS NOT NULL');
    $s->execute([$id]);$r=$s->fetch(PDO::FETCH_ASSOC);return $r?:null;
}
function auth_user(PDO $pdo):array {
    $id=$_SESSION['user_id']??0;
    $r=is_int($id)?find_account($pdo,$id):null;
    if(!$r){session_write_close();output(401,['error'=>'Sign in to continue.']);}
    session_write_close();return $r;
}
function json_body():array {
    if(!str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json'))output(415,['error'=>'JSON required.']);
    $raw=file_get_contents('php://input',false,null,0,32769);
    if(strlen($raw)>32768)output(413,['error'=>'Request too large.']);
    $body=json_decode($raw,true,32,JSON_THROW_ON_ERROR);
    if(!is_array($body))output(400,['error'=>'Invalid request.']);return $body;
}
function auth_route(PDO $pdo,string $route):void {
    start_auth();
    $method=$_SERVER['REQUEST_METHOD'];
    if($route==='session' && $method==='GET'){
        $id=$_SESSION['user_id']??0;$r=is_int($id)?find_account($pdo,$id):null;
        session_write_close();output(200,['user'=>$r?profile($r):null]);
    }
    if($method!=='POST')output(405,['error'=>'Method not allowed.']);
    $v=json_body();
    if($route==='logout'){
        $_SESSION=[];$p=session_get_cookie_params();setcookie(session_name(),'',time()-3600,$p['path'],$p['domain'],$p['secure'],$p['httponly']);
        session_destroy();output(200,['user'=>null]);
    }
    $email=is_string($v['email']??null)?strtolower(trim($v['email'])):'';
    $password=$v['password']??null;
    if(!filter_var($email,FILTER_VALIDATE_EMAIL)||strlen($email)>190||!is_string($password)||strlen($password)>128)output(400,['error'=>'Enter a valid email and password.']);
    if($route==='register'){
        $role=$v['role']??null;$name=$v['name']??null;$phone=$v['phone']??null;$area=$v['area']??null;
        if(!in_array($role,['customer','partner'],true)||!valid_text($name,80)||!valid_text($area,100)||!is_string($phone)||!preg_match('/^\+?[0-9]{7,15}$/',trim($phone))||strlen($password)<12)output(400,['error'=>'Enter name, area, a valid phone number and at least 12 password characters.']);
        $s=$pdo->prepare('INSERT INTO demo_users(role,display_name,email,phone,area,password_hash) VALUES(?,?,?,?,?,?)');
        try{$s->execute([$role,trim($name),$email,trim($phone),trim($area),password_hash($password,PASSWORD_DEFAULT)]);}
        catch(PDOException $e){if($e->getCode()==='23000')output(409,['error'=>'This email is already registered. Please sign in.']);throw $e;}
        session_regenerate_id(true);$_SESSION['user_id']=(int)$pdo->lastInsertId();
        $r=find_account($pdo,$_SESSION['user_id']);session_write_close();output(201,['user'=>profile($r)]);
    }
    if($route==='login'){
        $s=$pdo->prepare('SELECT * FROM demo_users WHERE email=? AND password_hash IS NOT NULL');$s->execute([$email]);$r=$s->fetch(PDO::FETCH_ASSOC);
        if($r && $r['locked_until'] && strtotime($r['locked_until'])>time())output(429,['error'=>'Too many attempts. Try again in 15 minutes.']);
        $dummy='$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.';
        $ok=password_verify($password,$r?$r['password_hash']:$dummy);
        if(!$r || !$ok){
            if($r){$s=$pdo->prepare('UPDATE demo_users SET locked_until=IF(failed_logins>=4,DATE_ADD(NOW(),INTERVAL 15 MINUTE),NULL),failed_logins=IF(failed_logins>=4,0,failed_logins+1) WHERE id=?');$s->execute([$r['id']]);}
            output(401,['error'=>'Email or password is incorrect.']);
        }
        $pdo->prepare('UPDATE demo_users SET failed_logins=0,locked_until=NULL WHERE id=?')->execute([$r['id']]);
        session_regenerate_id(true);$_SESSION['user_id']=(int)$r['id'];session_write_close();output(200,['user'=>profile($r)]);
    }
    output(404,['error'=>'Endpoint not found.']);
}
